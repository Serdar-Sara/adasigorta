package com.ada.sigorta.security;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import static org.springframework.security.config.Customizer.withDefaults;


@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .cors(withDefaults())
                .csrf(csrf -> csrf.disable())
                .authorizeHttpRequests(auth -> auth
                                .requestMatchers(HttpMethod.GET, "/files/**").permitAll()
                                .requestMatchers("/api/auth/**").permitAll()
                                // Customer endpoints
                                .requestMatchers("/api/customer/me").hasRole("CUSTOMER")
                                .requestMatchers("/api/customer").hasRole("CUSTOMER")
                                // Avoid broad wildcard here to not shadow admin paths under /api/customer/**
                                // Admin endpoints
                                .requestMatchers("/api/customer/admin/create").hasRole("ADMIN")
                                .requestMatchers("/api/policies/admin/**").hasRole("ADMIN")
                                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                                // Policies
                                .requestMatchers("/api/policies", "/api/policies/**").hasRole("CUSTOMER")
                                .requestMatchers("/api/policies/me").hasRole("CUSTOMER")
                                // Coverages - allow both CUSTOMER and ADMIN for management and listing
                                .requestMatchers("/api/coverages", "/api/coverages/**").hasAnyRole("CUSTOMER", "ADMIN")
                                // Cards (explicitly include base path and subpaths)
                                .requestMatchers("/api/cards", "/api/cards/**").hasRole("CUSTOMER")
                                // Claims
                                .requestMatchers("/api/claims/**").hasAnyRole("CUSTOMER", "ADMIN")
                                .anyRequest().authenticated()
                )
                .sessionManagement(sess -> sess.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

 

	@Bean
    public AuthenticationManager authManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public PasswordEncoder encoder() {
        return new BCryptPasswordEncoder();
    }

    // CORS 
    @Bean
    public WebMvcConfigurer corsConfigurer() {
        return new WebMvcConfigurer() {
            @Override
            public void addCorsMappings(CorsRegistry registry) {
                registry.addMapping("/**")
                    .allowedOrigins("http://localhost:5173")
                    .allowedMethods("*")
                    .allowedHeaders("*");
            }
        };
    }
}
