package com.ada.sigorta.payment.repository;

import com.ada.sigorta.customer.model.Customer;
import com.ada.sigorta.payment.model.PaymentCard;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentCardRepository extends JpaRepository<PaymentCard, Long> {
    List<PaymentCard> findByCustomerAndIsActiveTrue(Customer customer);
    Optional<PaymentCard> findByCustomerAndIsDefaultTrueAndIsActiveTrue(Customer customer);
}
