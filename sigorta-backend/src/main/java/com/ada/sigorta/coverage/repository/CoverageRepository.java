package com.ada.sigorta.coverage.repository;

import com.ada.sigorta.coverage.model.Coverage;
import com.ada.sigorta.policy.model.PolicyType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CoverageRepository extends JpaRepository<Coverage, Long> {
    List<Coverage> findByPolicyTypeAndIsActiveTrue(PolicyType policyType);
    List<Coverage> findByIsActiveTrue();

    // Ordered variants for stable UI ordering
    List<Coverage> findByPolicyTypeAndIsActiveTrueOrderByNameAsc(PolicyType policyType);
    List<Coverage> findByIsActiveTrueOrderByNameAsc();

    // Include inactive (admin views)
    List<Coverage> findByPolicyTypeOrderByNameAsc(PolicyType policyType);
    List<Coverage> findAllByOrderByNameAsc();
}
