package com.ada.sigorta.policy.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PolicyCardUpdateRequest {
    // If provided, use this saved card; otherwise use manual fields below
    private Long savedCardId;

    // Manual card fields (used when savedCardId is null)
    private String cardNumber;
    private String cardHolderName;
    private String expiryMonth;
    private String expiryYear;
    private String cvv;
}
