package com.ada.sigorta.coverage.model;

import com.ada.sigorta.policy.model.Policy;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "policy_coverages")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PolicyCoverage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "policy_id")
    private Policy policy;

    @ManyToOne
    @JoinColumn(name = "coverage_id")
    private Coverage coverage;
}
