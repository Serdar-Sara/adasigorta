package com.ada.sigorta.policy.controller;

import com.ada.sigorta.policy.dto.PolicyDetailResponse;
import com.ada.sigorta.policy.dto.PolicyCardUpdateRequest;
import com.ada.sigorta.policy.dto.PolicyRequest;
import com.ada.sigorta.policy.dto.PolicyResponse;
import com.ada.sigorta.policy.service.PolicyService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/policies")
@RequiredArgsConstructor
public class PolicyController {

    private final PolicyService policyService;

    @PostMapping
    public void createPolicy(@RequestBody PolicyRequest request, Authentication authentication) {
        policyService.createPolicy(request, authentication);
    }

    @GetMapping("/me")
    public List<PolicyResponse> getMyPolicies(Authentication authentication) {
        return policyService.getMyPolicies(authentication);
    }

    @GetMapping("/{policyId}")
    public PolicyDetailResponse getPolicyDetail(@PathVariable Long policyId, Authentication authentication) {
        return policyService.getPolicyDetail(policyId, authentication);
    }

    // Admin endpoints
    @GetMapping("/admin/all")
    public List<PolicyResponse> getAllPolicies() {
        return policyService.getAllPolicies();
    }

    @PostMapping("/admin/{policyId}/approve")
    public void approvePolicy(@PathVariable Long policyId) {
        policyService.approvePolicy(policyId);
    }

    @PostMapping("/admin/{policyId}/reject")
    public void rejectPolicy(@PathVariable Long policyId) {
        policyService.rejectPolicy(policyId);
    }

    // Customer payment endpoint
    @PostMapping("/{policyId}/pay")
    public void makePayment(@PathVariable Long policyId, Authentication authentication) {
        policyService.makePayment(policyId, authentication);
    }

    // Customer delete policy endpoint
    @DeleteMapping("/{policyId}")
    public void deletePolicy(@PathVariable Long policyId, Authentication authentication) {
        System.out.println("DELETE endpoint çağrıldı - Policy ID: " + policyId);
        System.out.println("Authentication: " + authentication.getName());
        policyService.deletePolicy(policyId, authentication);
        System.out.println("Policy başarıyla silindi");
    }

    @PutMapping("/{policyId}/card")
    public void updatePolicyCard(@PathVariable Long policyId,
                                 @RequestBody PolicyCardUpdateRequest request,
                                 Authentication authentication) {
        policyService.updatePolicyCard(policyId, request, authentication);
    }
}
