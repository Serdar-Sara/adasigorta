package com.ada.sigorta.claim.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateClaimRequest {
    
    @NotNull(message = "Policy ID is required")
    private Long policyId;
    
    @NotBlank(message = "Description is required")
    private String description;
} 