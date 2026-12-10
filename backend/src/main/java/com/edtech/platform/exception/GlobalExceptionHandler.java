
package com.edtech.platform.exception;

import com.edtech.platform.article.exception.ArticleAccessDeniedException;
import com.edtech.platform.article.exception.ArticleNotFoundException;
import com.edtech.platform.blog.exception.BlogAccessDeniedException;
import com.edtech.platform.blog.exception.BlogCategoryNotFoundException;
import com.edtech.platform.blog.exception.BlogNotFoundException;
import com.edtech.platform.blog.exception.BlogRevisionNotFoundException;
import com.edtech.platform.blog.exception.BlogTagNotFoundException;
import com.edtech.platform.blog.exception.DuplicateBlogSlugException;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private ResponseEntity<Map<String, Object>> buildResponse(
            HttpStatus status,
            String message,
            Object details) {

        Map<String, Object> response = new LinkedHashMap<>();

        response.put("timestamp", LocalDateTime.now());
        response.put("status", status.value());
        response.put("error", status.getReasonPhrase());
        response.put("message", message);

        if (details != null) {
            response.put("details", details);
        }

        return ResponseEntity.status(status).body(response);
    }

    // Blog & Article resource not found
    @ExceptionHandler({
            BlogNotFoundException.class,
            BlogCategoryNotFoundException.class,
            BlogRevisionNotFoundException.class,
            BlogTagNotFoundException.class,
            ArticleNotFoundException.class
    })
    public ResponseEntity<Map<String, Object>> handleNotFound(
            RuntimeException exception) {

        return buildResponse(
                HttpStatus.NOT_FOUND,
                exception.getMessage(),
                null
        );
    }

    // Access denied
    @ExceptionHandler({
            BlogAccessDeniedException.class,
            ArticleAccessDeniedException.class,
            AccessDeniedException.class
    })
    public ResponseEntity<Map<String, Object>> handleAccessDenied(
            RuntimeException exception) {

        return buildResponse(
                HttpStatus.FORBIDDEN,
                exception.getMessage() != null ? exception.getMessage() : "Access is denied.",
                null
        );
    }

    // Duplicate blog slug
    @ExceptionHandler(DuplicateBlogSlugException.class)
    public ResponseEntity<Map<String, Object>> handleDuplicateSlug(
            DuplicateBlogSlugException exception) {

        return buildResponse(
                HttpStatus.CONFLICT,
                exception.getMessage(),
                null
        );
    }

    // Invalid request body
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidationErrors(
            MethodArgumentNotValidException exception) {

        Map<String, String> errors = new LinkedHashMap<>();

        for (FieldError error :
                exception.getBindingResult().getFieldErrors()) {

            errors.putIfAbsent(
                    error.getField(),
                    error.getDefaultMessage()
            );
        }

        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "Validation failed.",
                errors
        );
    }

    // Invalid arguments
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> handleIllegalArgument(
            IllegalArgumentException exception) {

        return buildResponse(
                HttpStatus.BAD_REQUEST,
                exception.getMessage(),
                null
        );
    }

    // Invalid workflow state
    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, Object>> handleIllegalState(
            IllegalStateException exception) {

        return buildResponse(
                HttpStatus.CONFLICT,
                exception.getMessage(),
                null
        );
    }

    // Database constraint violations
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, Object>> handleDataIntegrityViolation(
            DataIntegrityViolationException exception) {

        return buildResponse(
                HttpStatus.CONFLICT,
                "The request conflicts with existing data.",
                null
        );
    }

    // Unexpected errors
    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleGeneralException(
            Exception exception) {

        return buildResponse(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "An unexpected error occurred.",
                null
        );
    }
}
