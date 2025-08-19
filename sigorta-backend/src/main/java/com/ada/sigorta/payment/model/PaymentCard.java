package com.ada.sigorta.payment.model;

import com.ada.sigorta.customer.model.Customer;
import jakarta.persistence.*;
import lombok.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.constraints.*;

@Entity
@Table(name = "payment_cards")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaymentCard {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "customer_id")
    @JsonIgnore
    private Customer customer;

    @Pattern(regexp = "^\\d{12,19}$", message = "Kart numarası 12-19 hane rakam olmalıdır")
    private String cardNumber; // Encrypted in production

    @NotBlank
    @Size(max = 50)
    private String cardHolderName;

    @Pattern(regexp = "^(0[1-9]|1[0-2])$", message = "Ay 01-12 aralığında olmalıdır")
    private String expiryMonth;

    @Pattern(regexp = "^\\d{2}$", message = "Yıl 2 hane olmalıdır")
    private String expiryYear;

    @Pattern(regexp = "^\\d{3,4}$", message = "CVV 3-4 hane olmalıdır")
    private String cvv; // Encrypted in production
    
    @Builder.Default
    private boolean isDefault = false;
    
    @Builder.Default
    private boolean isActive = true;
}
