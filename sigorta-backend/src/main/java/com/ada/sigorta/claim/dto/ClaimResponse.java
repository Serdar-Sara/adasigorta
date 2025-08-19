package com.ada.sigorta.claim.dto;

import com.ada.sigorta.claim.model.ClaimStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ClaimResponse {
    
    private Long id;
    private Long policyId;
    private String policyType;
    private String customerName;
    private String description;
    private LocalDateTime claimDate;
    private ClaimStatus status;
} 