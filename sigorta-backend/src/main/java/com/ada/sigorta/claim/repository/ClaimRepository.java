package com.ada.sigorta.claim.repository;

import com.ada.sigorta.claim.model.Claim;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ClaimRepository extends JpaRepository<Claim, Long> {
    
    @Query("SELECT c FROM Claim c WHERE c.policy.customer.id = :customerId")
    List<Claim> findByCustomerId(@Param("customerId") Long customerId);
    
    @Query("SELECT c FROM Claim c WHERE c.policy.id = :policyId")
    List<Claim> findByPolicyId(@Param("policyId") Long policyId);
    
    @Query("SELECT c FROM Claim c WHERE c.status = :status")
    List<Claim> findByStatus(@Param("status") com.ada.sigorta.claim.model.ClaimStatus status);
} 