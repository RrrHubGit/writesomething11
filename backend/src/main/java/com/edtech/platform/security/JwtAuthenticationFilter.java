
package com.edtech.platform.security;

import com.edtech.platform.user.entity.AccountApprovalStatus;
import com.edtech.platform.user.entity.User;
import com.edtech.platform.user.repository.UserRepository;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Collections;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserRepository userRepository;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            UserRepository userRepository) {

        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getServletPath();
        return "/api/users/login".equals(path) || "/api/users/register".equals(path);
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");

        // No JWT provided: continue to the next security filter.
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = authHeader.substring(7);

        try {
            String email = jwtService.extractEmail(token);

            if (email != null &&
                    SecurityContextHolder.getContext().getAuthentication() == null) {

                User user = userRepository.findByEmail(email).orElse(null);

                // Check whether the account exists and is approved.
                if (user == null
                        || !user.isEnabled()
                        || user.getApprovalStatus() != AccountApprovalStatus.APPROVED) {

                    SecurityContextHolder.clearContext();

                    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                    response.setContentType("application/json");
                    response.getWriter().write(
                            "{\"message\":\"Account is not authorized. Please contact admin.\"}"
                    );
                    return;
                }

                // Validate JWT signature, expiration and required claims.
                if (!jwtService.isTokenValid(token, email)) {
                    SecurityContextHolder.clearContext();

                    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                    response.setContentType("application/json");
                    response.getWriter().write(
                            "{\"message\":\"Invalid or expired authentication token.\"}"
                    );
                    return;
                }

                // Extract session ID from the JWT.
                String tokenSessionId = jwtService.extractSessionId(token);

                // Get the currently active session from the database.
                String activeSessionId = user.getActiveSessionId();

                // Only the latest login session is allowed.
                if (tokenSessionId == null
                        || activeSessionId == null
                        || !tokenSessionId.equals(activeSessionId)) {

                    SecurityContextHolder.clearContext();

                    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                    response.setContentType("application/json");
                    response.getWriter().write(
                            "{\"message\":\"Session expired. Please log in again.\"}"
                    );
                    return;
                }

                // Create authenticated user details.
                UserDetails userDetails =
                        org.springframework.security.core.userdetails.User
                                .withUsername(email)
                                .password("")
                                .authorities(
                                        Collections.singletonList(
                                                new SimpleGrantedAuthority(
                                                        "ROLE_" + user.getRole().name()
                                                )
                                        )
                                )
                                .build();

                UsernamePasswordAuthenticationToken authentication =
                        new UsernamePasswordAuthenticationToken(
                                userDetails,
                                null,
                                userDetails.getAuthorities()
                        );

                SecurityContextHolder.getContext()
                        .setAuthentication(authentication);
            }

        } catch (Exception exception) {

            // Invalid, malformed or expired JWT.
            SecurityContextHolder.clearContext();

            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json");
            response.getWriter().write(
                    "{\"message\":\"Invalid or expired authentication token.\"}"
            );
            return;
        }

        filterChain.doFilter(request, response);
    }
}
