package com.ada.sigorta.coverage.model;

import com.ada.sigorta.policy.model.PolicyType;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(
    name = "coverages",
    uniqueConstraints = {
        @UniqueConstraint(name = "uk_coverage_name_type", columnNames = {"name", "policy_type"})
    }
)
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Coverage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;
    private String description;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "policy_type", nullable = false)
    private PolicyType policyType;
    
    @Column(nullable = false)
    private BigDecimal basePremium;
    @Column(nullable = false)
    private BigDecimal coverageLimit;
    
    private boolean isActive = true;
}
