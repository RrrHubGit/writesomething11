package com.edtech.platform.config;

import com.edtech.platform.security.JwtAuthenticationFilter;

import jakarta.servlet.DispatcherType;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;

import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;

import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final List<String> allowedOriginPatterns;

    public SecurityConfig(
            JwtAuthenticationFilter jwtAuthenticationFilter,
            @Value("${app.cors.allowed-origins:http://localhost:*,http://127.0.0.1:*}")
            String allowedOrigins) {

        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.allowedOriginPatterns = Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }

    @Bean
    public FilterRegistrationBean<JwtAuthenticationFilter>
            jwtFilterRegistration() {

        FilterRegistrationBean<JwtAuthenticationFilter> registration =
                new FilterRegistrationBean<>();

        registration.setFilter(jwtAuthenticationFilter);
        registration.setEnabled(false);

        return registration;
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOriginPatterns(allowedOriginPatterns);
        config.setAllowedMethods(List.of(
                "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"
        ));
        config.setAllowedHeaders(List.of("*"));
        config.setExposedHeaders(List.of(
                "Content-Disposition",
                "Content-Type"
        ));
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);

        return source;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http)
            throws Exception {

        http
            .cors(Customizer.withDefaults())
            .csrf(csrf -> csrf.disable())

            .sessionManagement(session ->
                session.sessionCreationPolicy(
                    SessionCreationPolicy.STATELESS
                )
            )

            .authorizeHttpRequests(auth -> auth

                // Allow internal error dispatches
                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()

                // Public root and health probes
                .requestMatchers(HttpMethod.GET, "/", "/health").permitAll()

                // Browser preflight requests
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                // Authentication
                .requestMatchers(
                    "/api/users/register",
                    "/api/users/login"
                ).permitAll()

                // Existing admin endpoints
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .requestMatchers("/api/courses/admin/**").hasRole("ADMIN")
                .requestMatchers("/api/enrollments/admin/**").hasRole("ADMIN")

                // Public course & free-preview lesson browsing (write operations remain ADMIN-only)
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/courses",
                    "/api/courses/{id:[0-9]+}",
                    "/api/courses/search",
                    "/api/courses/category/**",
                    "/api/courses/level/**",
                    "/api/courses/page",
                    "/api/courses/page/category/**",
                    "/api/courses/*/lessons",
                    "/api/courses/*/lessons/{lessonId:[0-9]+}"
                ).permitAll()

                // Course management (ADMIN only)
                .requestMatchers(HttpMethod.POST, "/api/courses")
                    .hasRole("ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/courses/**")
                    .hasRole("ADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/courses/**")
                    .hasRole("ADMIN")
                .requestMatchers(HttpMethod.PATCH, "/api/courses/**")
                    .hasRole("ADMIN")

                // Lesson management
                .requestMatchers(HttpMethod.POST, "/api/courses/*/lessons/**")
                    .hasRole("ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/courses/*/lessons/**")
                    .hasRole("ADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/courses/*/lessons/**")
                    .hasRole("ADMIN")

                // Enrollment management
                .requestMatchers("/api/enrollments/**")
                    .authenticated()

                // Lesson progress tracking
                .requestMatchers("/api/progress/admin/**")
                    .hasRole("ADMIN")
                .requestMatchers("/api/progress/**")
                    .authenticated()

                // Payment & checkout
                .requestMatchers("/api/payments/admin/**")
                    .hasRole("ADMIN")
                .requestMatchers("/api/payments/**")
                    .authenticated()

                // Quiz management
                .requestMatchers("/api/admin/quizzes/**")
                    .hasRole("ADMIN")
                .requestMatchers("/api/admin/lessons/*/quizzes")
                    .hasRole("ADMIN")
                .requestMatchers("/api/lessons/*/quizzes")
                    .authenticated()
                .requestMatchers(HttpMethod.GET, "/api/quizzes/{quizId:[0-9]+}")
                    .authenticated()

                // Question management
                .requestMatchers("/api/admin/questions/**")
                    .hasRole("ADMIN")
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/quizzes/*/questions"
                ).hasRole("STUDENT")

                // Quiz attempts
                .requestMatchers(
                    "/api/quizzes/*/attempts",
                    "/api/quizzes/attempts/**"
                ).hasRole("STUDENT")

                // Public blog reading
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/blogs/public",
                    "/api/blogs/public/**"
                ).permitAll()
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/blogs/public/*/view"
                ).permitAll()

                // Blog administration
                .requestMatchers("/api/blogs/admin/**")
                    .hasRole("ADMIN")

                // Blog authoring and personal blog operations
                .requestMatchers("/api/blogs/**")
                    .authenticated()

                // Public category and tag reading
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/blog-categories",
                    "/api/blog-tags"
                ).permitAll()

                // Category and tag administration
                .requestMatchers(
                    "/api/blog-categories/**",
                    "/api/blog-tags/**"
                ).hasRole("ADMIN")

                // Public blog images
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/blog-images/**"
                ).permitAll()

                // Blog image upload
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/blog-images/upload"
                ).authenticated()

                // Public editorial articles (Education & Skills Trends)
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/articles/public",
                    "/api/articles/public/**",
                    "/api/articles/images/**"
                ).permitAll()
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/articles/public/*/view",
                    "/api/articles/public/*/helpful"
                ).permitAll()

                // Everything else requires authentication
                .anyRequest().authenticated()
            )

            .formLogin(form -> form.disable())
            .httpBasic(basic -> basic.disable())

            .addFilterBefore(
                jwtAuthenticationFilter,
                UsernamePasswordAuthenticationFilter.class
            );

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}