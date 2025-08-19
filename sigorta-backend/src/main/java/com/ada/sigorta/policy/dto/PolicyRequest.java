package com.ada.sigorta.policy.dto;



import com.ada.sigorta.policy.model.PolicyType;
import lombok.Data;

import java.time.LocalDate;
import java.util.List;

@Data
public class PolicyRequest {
    private PolicyType type;
    private LocalDate startDate;
    private LocalDate endDate;
    private double premium;

    // Coverage selection
    private List<Long> coverageIds;

    // Optional payment card info to save in account
    private String cardNumber;
    private String cardHolderName;
    private String expiryMonth;
    private String expiryYear;
    private String cvv;
    private boolean saveCard;
}
