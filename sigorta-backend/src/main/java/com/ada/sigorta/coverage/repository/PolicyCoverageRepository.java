package com.ada.sigorta.coverage.repository;

import com.ada.sigorta.coverage.model.PolicyCoverage;
import com.ada.sigorta.policy.model.Policy;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PolicyCoverageRepository extends JpaRepository<PolicyCoverage, Long> {
    List<PolicyCoverage> findByPolicy(Policy policy);
    void deleteByPolicy(Policy policy);
}
