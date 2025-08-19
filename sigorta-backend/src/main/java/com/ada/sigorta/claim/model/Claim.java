package com.ada.sigorta.claim.model;

import com.ada.sigorta.policy.model.Policy;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "claims")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Claim {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "policy_id", nullable = false)
    private Policy policy;
    
    @Column(name = "description", nullable = false, columnDefinition = "TEXT")
    private String description;
    
    @Column(name = "claim_date", nullable = false)
    private LocalDateTime claimDate;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private ClaimStatus status;

    @Builder.Default 
    @OneToMany(mappedBy = "claim", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private List<com.ada.sigorta.claimfile.model.ClaimFile> files = new ArrayList<>();

    public List<com.ada.sigorta.claimfile.model.ClaimFile> getFiles() {
        return files;
    }
    
    @PrePersist
    protected void onCreate() {
        claimDate = LocalDateTime.now();
        if (status == null) {
            status = ClaimStatus.PENDING;
        }
    }
}