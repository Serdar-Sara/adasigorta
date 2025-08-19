package com.ada.sigorta.claimfile.controller;

import com.ada.sigorta.claimfile.model.ClaimFile;
import com.ada.sigorta.claimfile.service.ClaimFileService;
import com.ada.sigorta.storage.S3PresignService;
import jakarta.validation.constraints.NotNull;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.*;

@RestController
@RequestMapping("/api")
@Validated
public class ClaimFileController {

    private final ClaimFileService service;
    @Autowired(required = false)
    private S3PresignService presign;

    public ClaimFileController(ClaimFileService service) {
        this.service = service;
    }

    @PostMapping(path = "/claims/{id}/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public List<Map<String, Object>> upload(
            @PathVariable("id") Long claimId,
            @RequestPart("files") @NotNull List<MultipartFile> files
    ) throws IOException {
        if (files.isEmpty()) throw new IllegalArgumentException("At least one file is required");
        List<Map<String, Object>> results = new ArrayList<>();
        for (MultipartFile f : files) {
            ClaimFile saved = service.uploadToClaim(claimId, f);
            Map<String, Object> dto = Map.of(
                    "id", saved.getId(),
                    "storedFilename", saved.getStoredFilename(),
                    "originalFilename", saved.getOriginalFilename(),
                    "contentType", saved.getContentType(),
                    "size", saved.getSize(),
                    "viewUrl", presign != null ? ("/api/claims/" + claimId + "/files/" + saved.getId() + "/presign-view-url") : ("/files/" + saved.getStoredFilename()),
                    "downloadUrl", "/api/files/" + saved.getStoredFilename() + "/download"
            );
            results.add(dto);
        }
        return results;
    }

    @GetMapping("/claims/{id}/files")
    public List<Map<String, Object>> list(@PathVariable("id") Long claimId) {
        return service.list(claimId).stream().map(cf -> Map.<String, Object>of(
                "id", cf.getId(),
                "storedFilename", cf.getStoredFilename(),
                "originalFilename", cf.getOriginalFilename(),
                "contentType", cf.getContentType(),
                "size", cf.getSize(),
                "createdAt", cf.getCreatedAt(),
                "viewUrl", presign != null ? ("/api/claims/" + claimId + "/files/" + cf.getId() + "/presign-view-url") : ("/files/" + cf.getStoredFilename()),
                "downloadUrl", "/api/files/" + cf.getStoredFilename() + "/download"
        )).toList();
    }

    @GetMapping("/files/{filename:.+}/download")
    public ResponseEntity<Resource> download(@PathVariable("filename") String filename) {
        // Fetch metadata
        ClaimFile meta = service.getByStoredFilename(filename);
        Resource resource = service.loadResource(filename);

        String original = meta.getOriginalFilename();
        String encoded = URLEncoder.encode(original, StandardCharsets.UTF_8);
        MediaType mediaType;
        try {
            mediaType = MediaType.parseMediaType(meta.getContentType());
        } catch (Exception e) {
            mediaType = MediaType.APPLICATION_OCTET_STREAM;
        }

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename*=UTF-8''" + encoded)
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_LENGTH, String.valueOf(meta.getSize()))
                .body(resource);
    }

    // ===== Presigned URL flow =====

    @PostMapping(path = "/claims/{id}/files/presign-upload", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> presignUpload(
            @PathVariable("id") Long claimId,
            @RequestBody Map<String, Object> body
    ) {
        if (presign == null) throw new IllegalStateException("Presign service not available (storage.type != s3)");
        String filename = Objects.toString(body.getOrDefault("filename", "file"));
        String contentType = (String) body.getOrDefault("contentType", "application/octet-stream");
        int expiresIn = ((Number) body.getOrDefault("expiresIn", 900)).intValue();
        Map<String, Object> r = presign.presignUpload(filename, contentType, expiresIn);
        // client will upload to r.url and then call confirm
        return r;
    }

    @PostMapping(path = "/claims/{id}/files/confirm", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> confirmUpload(
            @PathVariable("id") Long claimId,
            @RequestBody Map<String, Object> body
    ) {
        String storedFilename = Objects.toString(body.get("storedFilename"), null);
        String originalFilename = Objects.toString(body.get("originalFilename"), null);
        String contentType = (String) body.getOrDefault("contentType", "application/octet-stream");
        long size = ((Number) body.getOrDefault("size", 0)).longValue();
        if (storedFilename == null || originalFilename == null || size <= 0) {
            throw new IllegalArgumentException("storedFilename, originalFilename and size are required");
        }
        ClaimFile saved = service.createFromS3(claimId, storedFilename, originalFilename, contentType, size);
        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("id", saved.getId());
        dto.put("storedFilename", saved.getStoredFilename());
        dto.put("originalFilename", saved.getOriginalFilename());
        dto.put("contentType", saved.getContentType());
        dto.put("size", saved.getSize());
        dto.put("viewUrl", presign != null ? ("/api/claims/" + claimId + "/files/" + saved.getId() + "/presign-view-url") : ("/files/" + saved.getStoredFilename()));
        dto.put("downloadUrl", "/api/files/" + saved.getStoredFilename() + "/download");
        return dto;
    }

    @GetMapping("/files/{filename:.+}/presign-download")
    public Map<String, Object> presignDownload(@PathVariable("filename") String filename,
                                               @RequestParam(name = "expiresIn", defaultValue = "300") int expiresIn) {
        if (presign == null) throw new IllegalStateException("Presign service not available (storage.type != s3)");
        return presign.presignDownload(filename, expiresIn);
    }

    @DeleteMapping("/claims/{id}/files/{fileId}")
    public ResponseEntity<Void> delete(
            @PathVariable("id") Long claimId,
            @PathVariable("fileId") Long fileId
    ) throws IOException {
        service.deleteFromClaim(claimId, fileId);
        return ResponseEntity.noContent().build();
    }

    // ===== Presigned VIEW (inline) =====
    @GetMapping("/claims/{id}/files/{fileId}/presign-view")
    public ResponseEntity<Void> presignViewForCustomer(
            @PathVariable("id") Long claimId,
            @PathVariable("fileId") Long fileId,
            @RequestParam(name = "expiresIn", defaultValue = "300") int expiresIn
    ) {
        if (presign == null) throw new IllegalStateException("Presign service not available (storage.type != s3)");
        ClaimFile cf = service.getById(fileId);
        if (cf.getClaim() == null || !cf.getClaim().getId().equals(claimId)) {
            throw new IllegalArgumentException("File does not belong to the specified claim");
        }
        // Authorization: customers can only access their own claim files; admins can access any.
        boolean isAdmin = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication()
                .getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        if (!isAdmin) {
            String username = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName();
            String ownerUsername = cf.getClaim().getPolicy().getCustomer().getUser().getUsername();
            if (ownerUsername == null || !ownerUsername.equals(username)) {
                throw new IllegalArgumentException("You are not allowed to view this file");
            }
        }
        Map<String, Object> m = presign.presignView(cf.getStoredFilename(), cf.getOriginalFilename(), cf.getContentType(), expiresIn);
        String url = (String) m.get("url");
        return ResponseEntity.status(HttpStatus.FOUND) // 302 redirect
                .header(HttpHeaders.LOCATION, url)
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .build();
    }

    @GetMapping("/claims/{id}/files/{fileId}/presign-view-url")
    public Map<String, Object> presignViewUrlForCustomer(
            @PathVariable("id") Long claimId,
            @PathVariable("fileId") Long fileId,
            @RequestParam(name = "expiresIn", defaultValue = "300") int expiresIn
    ) {
        if (presign == null) throw new IllegalStateException("Presign service not available (storage.type != s3)");
        ClaimFile cf = service.getById(fileId);
        if (cf.getClaim() == null || !cf.getClaim().getId().equals(claimId)) {
            throw new IllegalArgumentException("File does not belong to the specified claim");
        }
        boolean isAdmin = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication()
                .getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        if (!isAdmin) {
            String username = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName();
            String ownerUsername = cf.getClaim().getPolicy().getCustomer().getUser().getUsername();
            if (ownerUsername == null || !ownerUsername.equals(username)) {
                throw new IllegalArgumentException("You are not allowed to view this file");
            }
        }
        return presign.presignView(cf.getStoredFilename(), cf.getOriginalFilename(), cf.getContentType(), expiresIn);
    }

    @GetMapping("/admin/files/{fileId}/presign-view-url")
    public Map<String, Object> presignViewUrlForAdmin(
            @PathVariable("fileId") Long fileId,
            @RequestParam(name = "expiresIn", defaultValue = "300") int expiresIn
    ) {
        if (presign == null) throw new IllegalStateException("Presign service not available (storage.type != s3)");
        ClaimFile cf = service.getById(fileId);
        return presign.presignView(cf.getStoredFilename(), cf.getOriginalFilename(), cf.getContentType(), expiresIn);
    }

    @DeleteMapping("/admin/files/{fileId}")
    public ResponseEntity<Void> adminDeleteFile(@PathVariable("fileId") Long fileId) throws IOException {
        ClaimFile cf = service.getById(fileId);
        Long claimId = cf.getClaim().getId();
        service.deleteFromClaim(claimId, fileId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/admin/files/{fileId}/presign-view")
    public ResponseEntity<Void> presignViewForAdmin(
            @PathVariable("fileId") Long fileId,
            @RequestParam(name = "expiresIn", defaultValue = "300") int expiresIn
    ) {
        if (presign == null) throw new IllegalStateException("Presign service not available (storage.type != s3)");
        ClaimFile cf = service.getById(fileId);
        Map<String, Object> m = presign.presignView(cf.getStoredFilename(), cf.getOriginalFilename(), cf.getContentType(), expiresIn);
        String url = (String) m.get("url");
        return ResponseEntity.status(HttpStatus.FOUND)
                .header(HttpHeaders.LOCATION, url)
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .build();
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> handleBadRequest(IllegalArgumentException ex) {
        Map<String, Object> body = Map.of(
                "error", "bad_request",
                "message", ex.getMessage()
        );
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body);
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, Object>> handleConflict(IllegalStateException ex) {
        Map<String, Object> body = Map.of(
                "error", "conflict",
                "message", ex.getMessage()
        );
        return ResponseEntity.status(HttpStatus.CONFLICT).body(body);
    }
}
