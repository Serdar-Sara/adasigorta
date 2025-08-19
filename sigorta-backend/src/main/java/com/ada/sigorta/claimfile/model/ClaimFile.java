package com.ada.sigorta.claimfile.model;

import com.ada.sigorta.claim.model.Claim;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.OffsetDateTime;

@Entity
@Table(name = "claim_files")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ClaimFile {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "stored_filename", nullable = false)
    private String storedFilename;     // e.g., a1b2c3.pdf

    @Column(name = "original_filename", nullable = false)
    private String originalFilename;   // e.g., invoice.pdf

    @Column(name = "content_type", nullable = false)
    private String contentType;        // e.g., application/pdf

    @Column(name = "size_bytes", nullable = false)
    private long size;                 // bytes

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt = OffsetDateTime.now();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "claim_id", nullable = false)
    private Claim claim;
}
