package com.ada.sigorta.policy.dto;

import com.ada.sigorta.policy.model.PolicyStatus;
import com.ada.sigorta.policy.model.PolicyType;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;
import java.util.List;

@Data
@Builder
public class PolicyDetailResponse {
    private Long id;
    private PolicyType type;
    private LocalDate startDate;
    private LocalDate endDate;
    private double premium;
    private boolean isPaid;
    private PolicyStatus status;
    private List<SelectedCoverageDTO> coverages;

    // Display-only payment card info used for this policy
    private String usedCardHolderName;
    private String usedCardLast4;
    private String usedCardExpiryMonth;
    private String usedCardExpiryYear;

    @Data
    @Builder
    public static class SelectedCoverageDTO {
        private Long id;
        private String name;
        private Double basePremium;
        private String limitText;
    }
}
