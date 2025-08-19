package com.ada.sigorta.policy.model;



import com.ada.sigorta.customer.model.Customer;
import com.ada.sigorta.claim.model.Claim;
import com.ada.sigorta.coverage.model.PolicyCoverage;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.util.List;

@Builder
@Entity
@Table(name = "policies")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Policy {


    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    
    @Enumerated(EnumType.STRING)
    private PolicyType type;

    
    private LocalDate startDate;
    private LocalDate endDate;

    
    private double premium;
    private boolean isPaid;
    
    @Enumerated(EnumType.STRING)
    @Builder.Default
    private PolicyStatus status = PolicyStatus.PENDING;

    // Minimal information about the payment card used for this policy (for display only)
    private String usedCardHolderName;
    private String usedCardLast4;
    private String usedCardExpiryMonth;
    private String usedCardExpiryYear;

    
    @ManyToOne
    @JoinColumn(name = "customer_id")
    private Customer customer;
    
    @OneToMany(mappedBy = "policy", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Claim> claims;

    @OneToMany(mappedBy = "policy", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<PolicyCoverage> selectedCoverages;
}

