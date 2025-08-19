package com.ada.sigorta.claim.dto;

import com.ada.sigorta.claim.model.ClaimStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotNull;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateClaimStatusRequest {
    
    @NotNull(message = "Status is required")
    private ClaimStatus status;
} 