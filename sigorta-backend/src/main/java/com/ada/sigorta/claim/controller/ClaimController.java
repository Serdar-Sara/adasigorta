package com.ada.sigorta.claim.controller;

import com.ada.sigorta.claim.dto.ClaimResponse;
import com.ada.sigorta.claim.dto.CreateClaimRequest;
import com.ada.sigorta.claim.dto.UpdateClaimStatusRequest;
import com.ada.sigorta.claim.model.ClaimStatus;
import com.ada.sigorta.claim.service.ClaimService;
import com.ada.sigorta.claimfile.service.ClaimFileService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import jakarta.validation.Valid;
import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/claims")
@RequiredArgsConstructor
public class ClaimController {
    
    private final ClaimService claimService;
    private final ClaimFileService claimFileService;
    
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ClaimResponse> createClaim(
            @RequestParam Long policyId,
            @RequestParam String description,
            @RequestPart("files") MultipartFile[] files
    ) {
        // Validate files: at least 1 and allowed types only
        if (files == null || files.length == 0) {
            return new ResponseEntity<>(HttpStatus.BAD_REQUEST);
        }

        for (MultipartFile file : files) {
            if (file == null || file.isEmpty()) {
                return new ResponseEntity<>(HttpStatus.BAD_REQUEST);
            }
            String contentType = file.getContentType();
            String filename = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase() : "";
            boolean allowed =
                    (contentType != null && (
                            contentType.equals("image/jpeg") ||
                            contentType.equals("image/png") ||
                            contentType.equals("application/pdf")
                    ))
                    || filename.endsWith(".jpg") || filename.endsWith(".jpeg") || filename.endsWith(".png") || filename.endsWith(".pdf");
            if (!allowed) {
                return new ResponseEntity<>(HttpStatus.BAD_REQUEST);
            }
        }

        // Build request DTO and delegate to service
        CreateClaimRequest request = CreateClaimRequest.builder()
                .policyId(policyId)
                .description(description)
                .build();
        ClaimResponse response = claimService.createClaim(request);

        // Persist each uploaded file and link to the newly created claim
        try {
            for (MultipartFile file : files) {
                claimFileService.uploadToClaim(response.getId(), file);
            }
        } catch (IOException e) {
            // If file save fails, return 500. Optionally, we could roll back claim creation if needed.
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
    
    @GetMapping("/customer/{customerId}")
    public ResponseEntity<List<ClaimResponse>> getClaimsByCustomerId(@PathVariable Long customerId) {
        List<ClaimResponse> claims = claimService.getClaimsByCustomerId(customerId);
        return ResponseEntity.ok(claims);
    }
    
    @GetMapping
    public ResponseEntity<List<ClaimResponse>> getAllClaims() {
        List<ClaimResponse> claims = claimService.getAllClaims();
        return ResponseEntity.ok(claims);
    }
    
    @GetMapping("/{claimId}")
    public ResponseEntity<ClaimResponse> getClaimById(@PathVariable Long claimId) {
        ClaimResponse claim = claimService.getClaimById(claimId);
        return ResponseEntity.ok(claim);
    }
    
    @PutMapping("/{claimId}/status")
    public ResponseEntity<ClaimResponse> updateClaimStatus(
            @PathVariable Long claimId,
            @Valid @RequestBody UpdateClaimStatusRequest request) {
        ClaimResponse response = claimService.updateStatus(claimId, request.getStatus());
        return ResponseEntity.ok(response);
    }
} 