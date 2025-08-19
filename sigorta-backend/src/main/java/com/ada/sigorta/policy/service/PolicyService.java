package com.ada.sigorta.policy.service;

import com.ada.sigorta.customer.model.Customer;
import com.ada.sigorta.customer.repository.CustomerRepository;
import com.ada.sigorta.coverage.model.Coverage;
import com.ada.sigorta.coverage.model.PolicyCoverage;
import com.ada.sigorta.coverage.repository.CoverageRepository;
import com.ada.sigorta.coverage.repository.PolicyCoverageRepository;
import com.ada.sigorta.policy.dto.PolicyDetailResponse;
import com.ada.sigorta.policy.dto.PolicyCardUpdateRequest;
import com.ada.sigorta.policy.dto.PolicyRequest;
import com.ada.sigorta.policy.dto.PolicyResponse;
import com.ada.sigorta.policy.model.Policy;
import com.ada.sigorta.policy.model.PolicyStatus;
import com.ada.sigorta.policy.repository.PolicyRepository;
import com.ada.sigorta.payment.model.PaymentCard;
import com.ada.sigorta.payment.repository.PaymentCardRepository;
import com.ada.sigorta.user.model.Users;
import com.ada.sigorta.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Objects;

import static java.util.stream.Collectors.toList;

@Service
@RequiredArgsConstructor
public class PolicyService {

    private final PolicyRepository policyRepository;
    private final UserRepository userRepository;
    private final CustomerRepository customerRepository;
    private final CoverageRepository coverageRepository;
    private final PolicyCoverageRepository policyCoverageRepository;
    private final PaymentCardRepository paymentCardRepository;

    public void createPolicy(PolicyRequest request, Authentication authentication) {
        Users user = userRepository.findByUsername(authentication.getName()).orElseThrow();
        Customer customer = customerRepository.findByUser(user);

        // Determine used card display info if card provided
        String usedHolder = null, usedLast4 = null, usedMonth = null, usedYear = null;
        if (request.getCardNumber() != null && !request.getCardNumber().isEmpty()) {
            String num = request.getCardNumber();
            usedLast4 = num.length() >= 4 ? num.substring(num.length() - 4) : num;
            usedHolder = request.getCardHolderName();
            usedMonth = request.getExpiryMonth();
            usedYear = request.getExpiryYear();
        }

        Policy policy = Policy.builder()
                .type(request.getType())
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .premium(request.getPremium())
                .isPaid(false)
                .status(PolicyStatus.PENDING)
                .customer(customer)
                .usedCardHolderName(usedHolder)
                .usedCardLast4(usedLast4)
                .usedCardExpiryMonth(usedMonth)
                .usedCardExpiryYear(usedYear)
                .build();

        policyRepository.save(policy);

        // Link selected coverages
        if (request.getCoverageIds() != null && !request.getCoverageIds().isEmpty()) {
            List<Coverage> coverages = coverageRepository.findAllById(request.getCoverageIds());
            // Optional: ensure all coverages match policy type
            coverages.stream()
                    .filter(c -> !Objects.equals(c.getPolicyType(), policy.getType()))
                    .findAny()
                    .ifPresent(c -> { throw new RuntimeException("Seçilen teminat, poliçe tipi ile uyumlu değil: " + c.getName()); });

            List<PolicyCoverage> links = coverages.stream().map(cov ->
                    PolicyCoverage.builder()
                            .policy(policy)
                            .coverage(cov)
                            .build()
            ).collect(toList());
            policyCoverageRepository.saveAll(links);
        }

        // Optionally save payment card to account
        if (request.isSaveCard() && request.getCardNumber() != null) {
            PaymentCard card = PaymentCard.builder()
                    .customer(customer)
                    .cardNumber(request.getCardNumber())
                    .cardHolderName(request.getCardHolderName())
                    .expiryMonth(request.getExpiryMonth())
                    .expiryYear(request.getExpiryYear())
                    .cvv(request.getCvv())
                    .isDefault(false)
                    .isActive(true)
                    .build();
            paymentCardRepository.save(card);
        }
    }

    public List<PolicyResponse> getMyPolicies(Authentication authentication) {
        Users user = userRepository.findByUsername(authentication.getName()).orElseThrow();
        Customer customer = customerRepository.findByUser(user);

        List<Policy> policies = policyRepository.findByCustomer(customer);
        return policies.stream().map(policy ->
                PolicyResponse.builder()
                        .id(policy.getId())
                        .type(policy.getType())
                        .startDate(policy.getStartDate())
                        .endDate(policy.getEndDate())
                        .premium(policy.getPremium())
                        .isPaid(policy.isPaid())
                        .status(policy.getStatus())
                        .build()
        ).collect(toList());
    }

    // Admin functions
    public List<PolicyResponse> getAllPolicies() {
        return policyRepository.findAll().stream().map(policy ->
                PolicyResponse.builder()
                        .id(policy.getId())
                        .type(policy.getType())
                        .startDate(policy.getStartDate())
                        .endDate(policy.getEndDate())
                        .premium(policy.getPremium())
                        .isPaid(policy.isPaid())
                        .status(policy.getStatus())
                        .customerName(policy.getCustomer().getName())
                        .build()
        ).collect(toList());
    }

    public void approvePolicy(Long policyId) {
        Policy policy = policyRepository.findById(policyId)
                .orElseThrow(() -> new RuntimeException("Policy bulunamadı"));
        policy.setStatus(PolicyStatus.APPROVED);
        policyRepository.save(policy);
    }

    public void rejectPolicy(Long policyId) {
        Policy policy = policyRepository.findById(policyId)
                .orElseThrow(() -> new RuntimeException("Policy bulunamadı"));
        policy.setStatus(PolicyStatus.REJECTED);
        policyRepository.save(policy);
    }

    public void makePayment(Long policyId, Authentication authentication) {
        System.out.println("makePayment çağrıldı - Policy ID: " + policyId);
        
        Users user = userRepository.findByUsername(authentication.getName()).orElseThrow();
        Customer customer = customerRepository.findByUser(user);
        
        Policy policy = policyRepository.findById(policyId)
                .orElseThrow(() -> new RuntimeException("Policy bulunamadı"));
        
        System.out.println("Policy bulundu - Status: " + policy.getStatus() + ", isPaid: " + policy.isPaid());
        
        if (!policy.getCustomer().getId().equals(customer.getId())) {
            throw new RuntimeException("Bu policy size ait değil");
        }
        
        if (policy.getStatus() != PolicyStatus.APPROVED) {
            throw new RuntimeException("Sadece onaylanmış policy'ler için ödeme yapabilirsiniz");
        }
        
        policy.setPaid(true);
        policy.setStatus(PolicyStatus.ACTIVE);
        policyRepository.save(policy);
        
        System.out.println("Ödeme tamamlandı - Status: " + policy.getStatus() + ", isPaid: " + policy.isPaid());
    }

    public void deletePolicy(Long policyId, Authentication authentication) {
        Users user = userRepository.findByUsername(authentication.getName()).orElseThrow();
        Customer customer = customerRepository.findByUser(user);
        
        Policy policy = policyRepository.findById(policyId)
                .orElseThrow(() -> new RuntimeException("Policy bulunamadı"));
        
        if (!policy.getCustomer().getId().equals(customer.getId())) {
            throw new RuntimeException("Bu policy size ait değil");
        }
        
        // Tüm policy'ler silinebilir (güvenlik kontrolü kaldırıldı)
        policyRepository.delete(policy);
    }

    public void updatePolicyCard(Long policyId, PolicyCardUpdateRequest request, Authentication authentication) {
        Users user = userRepository.findByUsername(authentication.getName()).orElseThrow();
        Customer customer = customerRepository.findByUser(user);

        Policy policy = policyRepository.findById(policyId)
                .orElseThrow(() -> new RuntimeException("Policy bulunamadı"));

        if (!policy.getCustomer().getId().equals(customer.getId())) {
            throw new RuntimeException("Bu policy size ait değil");
        }

        String usedHolder = null, usedLast4 = null, usedMonth = null, usedYear = null;

        if (request.getSavedCardId() != null) {
            PaymentCard card = paymentCardRepository.findById(request.getSavedCardId())
                    .orElseThrow(() -> new RuntimeException("Kart bulunamadı"));
            if (!card.getCustomer().getId().equals(customer.getId()) || !card.isActive()) {
                throw new RuntimeException("Bu kart size ait değil veya aktif değil");
            }
            String num = card.getCardNumber();
            usedLast4 = num != null && num.length() >= 4 ? num.substring(num.length() - 4) : num;
            usedHolder = card.getCardHolderName();
            usedMonth = card.getExpiryMonth();
            usedYear = card.getExpiryYear();
        } else {
            // Manual fields
            String num = request.getCardNumber();
            if (num != null && !num.isEmpty()) {
                usedLast4 = num.length() >= 4 ? num.substring(num.length() - 4) : num;
            }
            usedHolder = request.getCardHolderName();
            usedMonth = request.getExpiryMonth();
            usedYear = request.getExpiryYear();
        }

        policy.setUsedCardHolderName(usedHolder);
        policy.setUsedCardLast4(usedLast4);
        policy.setUsedCardExpiryMonth(usedMonth);
        policy.setUsedCardExpiryYear(usedYear);
        policyRepository.save(policy);
    }

    public PolicyDetailResponse getPolicyDetail(Long policyId, Authentication authentication) {
        Users user = userRepository.findByUsername(authentication.getName()).orElseThrow();
        Customer customer = customerRepository.findByUser(user);

        Policy policy = policyRepository.findById(policyId)
                .orElseThrow(() -> new RuntimeException("Policy bulunamadı"));

        if (!policy.getCustomer().getId().equals(customer.getId())) {
            throw new RuntimeException("Bu policy size ait değil");
        }

        List<PolicyCoverage> selected = policyCoverageRepository.findByPolicy(policy);

        List<PolicyDetailResponse.SelectedCoverageDTO> coverageDTOs = selected.stream().map(pc ->
                PolicyDetailResponse.SelectedCoverageDTO.builder()
                        .id(pc.getCoverage().getId())
                        .name(pc.getCoverage().getName())
                        .basePremium(pc.getCoverage().getBasePremium() != null ? pc.getCoverage().getBasePremium().doubleValue() : null)
                        .limitText(pc.getCoverage().getCoverageLimit() != null ? pc.getCoverage().getCoverageLimit().toPlainString() : null)
                        .build()
        ).collect(toList());

        return PolicyDetailResponse.builder()
                .id(policy.getId())
                .type(policy.getType())
                .startDate(policy.getStartDate())
                .endDate(policy.getEndDate())
                .premium(policy.getPremium())
                .isPaid(policy.isPaid())
                .status(policy.getStatus())
                .coverages(coverageDTOs)
                .usedCardHolderName(policy.getUsedCardHolderName())
                .usedCardLast4(policy.getUsedCardLast4())
                .usedCardExpiryMonth(policy.getUsedCardExpiryMonth())
                .usedCardExpiryYear(policy.getUsedCardExpiryYear())
                .build();
    }
}
