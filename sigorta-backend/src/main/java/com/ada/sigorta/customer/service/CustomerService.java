package com.ada.sigorta.customer.service;

import com.ada.sigorta.customer.dto.CreateCustomerRequest;
import com.ada.sigorta.customer.dto.CustomerRequest;
import com.ada.sigorta.customer.dto.CustomerResponse;
import com.ada.sigorta.customer.model.Customer;
import com.ada.sigorta.customer.repository.CustomerRepository;
import com.ada.sigorta.user.model.Role;
import com.ada.sigorta.user.model.Users;
import com.ada.sigorta.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import org.springframework.transaction.annotation.Transactional;



@Service
@RequiredArgsConstructor
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public void createCustomerByAdmin(CreateCustomerRequest request) {
        // Kullanıcı adı daha önce alınmış mı diye kontrol et
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new RuntimeException("Kullanıcı adı zaten alınmış.");
        }

        Users user = new Users();
        user.setUsername(request.getUsername());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(Role.ROLE_CUSTOMER);

        Customer customer = new Customer();
        customer.setUser(user);
        customer.setName(request.getName());
        customer.setPhone(request.getPhone());
        customer.setAddress(request.getAddress());
        customer.setNationalId(request.getNationalId());
        user.setCustomer(customer);

        userRepository.save(user);
    }

    public void updateCustomer(Long id, CustomerRequest request) {
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Müşteri bulunamadı"));

        customer.setNationalId(request.getNationalId());
        customer.setName(request.getName());
        customer.setPhone(request.getPhone());
        customer.setAddress(request.getAddress());

        customerRepository.save(customer);
    }

   @Transactional
public void deleteCustomer(Long id) {
    Customer customer = customerRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Müşteri bulunamadı - ID: " + id));
    
    // Cascade ve orphanRemoval sayesinde hem PaymentCard hem Policy silinecek
    customerRepository.delete(customer);
}


    public CustomerResponse getCustomerById(Long id) {
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Müşteri bulunamadı"));

        return CustomerResponse.builder()
                .id(customer.getId())
                .nationalId(customer.getNationalId())
                .name(customer.getName())
                .phone(customer.getPhone())
                .address(customer.getAddress())
                .build();
    }

    public CustomerResponse getMyCustomerInfo(Authentication authentication) {
        Users user = userRepository.findByUsername(authentication.getName()).orElseThrow();
        Customer customer = customerRepository.findByUser(user);

        return CustomerResponse.builder()
                .id(customer.getId())
                .nationalId(customer.getNationalId())
                .name(customer.getName())
                .phone(customer.getPhone())
                .address(customer.getAddress())
                .build();
    }

    public void updateMyCustomerInfo(Authentication authentication, CustomerRequest request) {
        System.out.println("updateMyCustomerInfo çağrıldı - User: " + authentication.getName());
        System.out.println("Request: " + request);
        
        Users user = userRepository.findByUsername(authentication.getName()).orElseThrow();
        Customer customer = customerRepository.findByUser(user);

        System.out.println("Customer bulundu: " + customer.getName());

        customer.setNationalId(request.getNationalId());
        customer.setName(request.getName());
        customer.setPhone(request.getPhone());
        customer.setAddress(request.getAddress());

        customerRepository.save(customer);
        System.out.println("Customer güncellendi");
    }
}
