package com.ada.sigorta.payment.controller;

import com.ada.sigorta.customer.model.Customer;
import com.ada.sigorta.customer.repository.CustomerRepository;
import com.ada.sigorta.payment.model.PaymentCard;
import com.ada.sigorta.payment.repository.PaymentCardRepository;
import com.ada.sigorta.user.model.Users;
import com.ada.sigorta.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/cards")
@RequiredArgsConstructor
public class PaymentCardController {

    private final PaymentCardRepository paymentCardRepository;
    private final UserRepository userRepository;
    private final CustomerRepository customerRepository;

    @GetMapping
    public List<PaymentCard> myCards(Authentication authentication) {
        Users user = userRepository.findByUsername(authentication.getName()).orElseThrow();
        Customer customer = customerRepository.findByUser(user);
        return paymentCardRepository.findByCustomerAndIsActiveTrue(customer);
    }

    @PostMapping
    public void addCard(@Valid @RequestBody PaymentCard card, Authentication authentication) {
        Users user = userRepository.findByUsername(authentication.getName()).orElseThrow();
        Customer customer = customerRepository.findByUser(user);
        card.setCustomer(customer);
        card.setActive(true);
        paymentCardRepository.save(card);
    }

    @DeleteMapping("/{cardId}")
    public void deleteCard(@PathVariable Long cardId, Authentication authentication) {
        Users user = userRepository.findByUsername(authentication.getName()).orElseThrow();
        Customer customer = customerRepository.findByUser(user);
        PaymentCard card = paymentCardRepository.findById(cardId).orElseThrow();
        if (!card.getCustomer().getId().equals(customer.getId())) {
            throw new RuntimeException("Bu kart size ait değil");
        }
        card.setActive(false);
        paymentCardRepository.save(card);
    }

    @PutMapping("/{cardId}")
    public PaymentCard updateCard(@PathVariable Long cardId,
                                  @Valid @RequestBody PaymentCard payload,
                                  Authentication authentication) {
        Users user = userRepository.findByUsername(authentication.getName()).orElseThrow();
        Customer customer = customerRepository.findByUser(user);

        PaymentCard card = paymentCardRepository.findById(cardId).orElseThrow();
        if (!card.getCustomer().getId().equals(customer.getId())) {
            throw new RuntimeException("Bu kart size ait değil");
        }

        // Update editable fields (do not persist CVV changes for security; ignore if provided)
        if (payload.getCardHolderName() != null) card.setCardHolderName(payload.getCardHolderName());
        if (payload.getCardNumber() != null) card.setCardNumber(payload.getCardNumber());
        if (payload.getExpiryMonth() != null) card.setExpiryMonth(payload.getExpiryMonth());
        if (payload.getExpiryYear() != null) card.setExpiryYear(payload.getExpiryYear());

        // Handle default card flag
        boolean makeDefault = payload.isDefault();
        if (makeDefault) {
            // unset other defaults for this customer
            List<PaymentCard> cards = paymentCardRepository.findByCustomerAndIsActiveTrue(customer);
            for (PaymentCard c : cards) {
                c.setDefault(c.getId().equals(card.getId()));
                paymentCardRepository.save(c);
            }
        } else {
            card.setDefault(false);
        }

        return paymentCardRepository.save(card);
    }
}
