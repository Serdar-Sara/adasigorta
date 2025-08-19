package com.ada.sigorta.claimfile.service;

import com.ada.sigorta.claim.model.Claim;
import com.ada.sigorta.claim.repository.ClaimRepository;
import com.ada.sigorta.claimfile.model.ClaimFile;
import com.ada.sigorta.claimfile.repository.ClaimFileRepository;
import com.ada.sigorta.storage.StoredFile;
import com.ada.sigorta.storage.StorageService;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@Service
public class ClaimFileService {

    private final ClaimRepository claimRepo;
    private final ClaimFileRepository fileRepo;
    private final StorageService storage;

    public ClaimFileService(ClaimRepository claimRepo, ClaimFileRepository fileRepo, StorageService storage) {
        this.claimRepo = claimRepo;
        this.fileRepo = fileRepo;
        this.storage = storage;
    }

    @Transactional
    public ClaimFile uploadToClaim(Long claimId, MultipartFile file) throws IOException {
        Claim claim = claimRepo.findById(claimId)
                .orElseThrow(() -> new IllegalArgumentException("Claim not found"));

        StoredFile sf = storage.save(file);

        ClaimFile cf = new ClaimFile();
        cf.setStoredFilename(sf.storedFilename());
        cf.setOriginalFilename(sf.originalFilename());
        cf.setContentType(sf.contentType());
        cf.setSize(sf.size());
        cf.setClaim(claim);

        return fileRepo.save(cf);
    }

    public List<ClaimFile> list(Long claimId) {
        return fileRepo.findByClaim_Id(claimId);
    }

    public Resource loadResource(String storedFilename) {
        return storage.loadAsResource(storedFilename);
    }

    public ClaimFile getByStoredFilename(String storedFilename) {
        return fileRepo.findByStoredFilename(storedFilename)
                .orElseThrow(() -> new IllegalArgumentException("File not found"));
    }

    public ClaimFile getById(Long fileId) {
        return fileRepo.findById(fileId)
                .orElseThrow(() -> new IllegalArgumentException("File not found"));
    }

    @Transactional
    public ClaimFile createFromS3(Long claimId,
                                  String storedFilename,
                                  String originalFilename,
                                  String contentType,
                                  long size) {
        Claim claim = claimRepo.findById(claimId)
                .orElseThrow(() -> new IllegalArgumentException("Claim not found"));

        ClaimFile cf = new ClaimFile();
        cf.setStoredFilename(storedFilename);
        cf.setOriginalFilename(originalFilename);
        cf.setContentType(contentType != null ? contentType : "application/octet-stream");
        cf.setSize(size);
        cf.setClaim(claim);

        return fileRepo.save(cf);
    }

    @Transactional
    public void deleteFromClaim(Long claimId, Long fileId) throws IOException {
        ClaimFile cf = fileRepo.findById(fileId)
                .orElseThrow(() -> new IllegalArgumentException("File not found"));
        if (cf.getClaim() == null || cf.getClaim().getId() == null || !cf.getClaim().getId().equals(claimId)) {
            throw new IllegalArgumentException("File does not belong to the specified claim");
        }
        long count = fileRepo.countByClaim_Id(claimId);
        if (count <= 1) {
            throw new IllegalStateException("At least one file must remain for this claim");
        }
        // Try to delete from storage (S3/local). Continue even if already missing.
        try {
            storage.delete(cf.getStoredFilename());
        } catch (IOException e) {
            // Re-throw only if it's a different IO problem; otherwise allow DB deletion to proceed.
            throw e;
        }
        fileRepo.delete(cf);
    }
}
