package com.ada.sigorta.claim.service;

import com.ada.sigorta.claim.dto.ClaimResponse;
import com.ada.sigorta.claim.dto.CreateClaimRequest;
import com.ada.sigorta.claim.model.Claim;
import com.ada.sigorta.claim.model.ClaimStatus;
import com.ada.sigorta.claim.repository.ClaimRepository;
import com.ada.sigorta.policy.model.Policy;
import com.ada.sigorta.policy.repository.PolicyRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class ClaimService {
    
    private final ClaimRepository claimRepository;
    private final PolicyRepository policyRepository;
    
    public ClaimResponse createClaim(CreateClaimRequest request) {
        Policy policy = policyRepository.findById(request.getPolicyId())
                .orElseThrow(() -> new RuntimeException("Policy not found"));
        
        Claim claim = Claim.builder()
                .policy(policy)
                .description(request.getDescription())
                .status(ClaimStatus.PENDING)
                .build();
        
        Claim savedClaim = claimRepository.save(claim);
        return mapToClaimResponse(savedClaim);
    }
    
    public List<ClaimResponse> getClaimsByCustomerId(Long customerId) {
        List<Claim> claims = claimRepository.findByCustomerId(customerId);
        return claims.stream()
                .map(this::mapToClaimResponse)
                .collect(Collectors.toList());
    }
    
    public List<ClaimResponse> getAllClaims() {
        List<Claim> claims = claimRepository.findAll();
        return claims.stream()
                .map(this::mapToClaimResponse)
                .collect(Collectors.toList());
    }
    
    public ClaimResponse updateStatus(Long claimId, ClaimStatus status) {
        Claim claim = claimRepository.findById(claimId)
                .orElseThrow(() -> new RuntimeException("Claim not found"));
        
        claim.setStatus(status);
        Claim updatedClaim = claimRepository.save(claim);
        return mapToClaimResponse(updatedClaim);
    }
    
    public ClaimResponse getClaimById(Long claimId) {
        Claim claim = claimRepository.findById(claimId)
                .orElseThrow(() -> new RuntimeException("Claim not found"));
        return mapToClaimResponse(claim);
    }
    
    private ClaimResponse mapToClaimResponse(Claim claim) {
        return ClaimResponse.builder()
                .id(claim.getId())
                .policyId(claim.getPolicy().getId())
                .policyType(claim.getPolicy().getType().toString())
                .customerName(claim.getPolicy().getCustomer().getName())
                .description(claim.getDescription())
                .claimDate(claim.getClaimDate())
                .status(claim.getStatus())
                .build();
    }
} 