package com.ada.sigorta.claimfile.repository;

import com.ada.sigorta.claimfile.model.ClaimFile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ClaimFileRepository extends JpaRepository<ClaimFile, Long> {
    List<ClaimFile> findByClaim_Id(Long claimId);
    Optional<ClaimFile> findByStoredFilename(String storedFilename);
    long countByClaim_Id(Long claimId);
}
