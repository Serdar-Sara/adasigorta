package com.ada.sigorta.config;

import com.ada.sigorta.user.model.Role;
import com.ada.sigorta.user.model.Users;
import com.ada.sigorta.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.security.crypto.password.PasswordEncoder;

@Component
@RequiredArgsConstructor
public class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${ADMIN_USERNAME:admin}")
    private String adminUsername;

    @Value("${ADMIN_PASSWORD:123456}")
    private String adminPassword;

    @Override
    public void run(ApplicationArguments args) {
        userRepository.findByUsername(adminUsername).ifPresentOrElse(user -> {
            if (user.getRole() != Role.ROLE_ADMIN) {
                user.setRole(Role.ROLE_ADMIN);
                userRepository.save(user);
                log.info("Existing user '{}' elevated to ROLE_ADMIN.", adminUsername);
            } else {
                log.info("Admin user '{}' already exists.", adminUsername);
            }
        }, () -> {
            Users admin = new Users();
            admin.setUsername(adminUsername);
            admin.setPassword(passwordEncoder.encode(adminPassword));
            admin.setRole(Role.ROLE_ADMIN);
            userRepository.save(admin);
            log.info("Admin user '{}' created.", adminUsername);
        });
    }
}
