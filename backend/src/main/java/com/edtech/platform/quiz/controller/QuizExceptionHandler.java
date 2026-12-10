
package com.edtech.platform.quiz.controller;

import com.edtech.platform.quiz.service.QuizTimeExpiredException;
import com.edtech.platform.quiz.service.QuizMaxAttemptsReachedException;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;


@RestControllerAdvice
public class QuizExceptionHandler {

    // Quiz time has expired
    @ExceptionHandler(QuizTimeExpiredException.class)
    public ResponseEntity<Map<String, String>> handleQuizTimeExpired(
            QuizTimeExpiredException exception) {

        return ResponseEntity
                .status(HttpStatus.GONE)
                .body(Map.of(
                        "error", "QUIZ_TIME_EXPIRED",
                        "message", exception.getMessage()
                ));
    }

    // Student has exhausted maximum attempts
    @ExceptionHandler(QuizMaxAttemptsReachedException.class)
    public ResponseEntity<Map<String, String>> handleMaxAttemptsReached(
            QuizMaxAttemptsReachedException exception) {

        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(Map.of(
                        "error", "MAX_ATTEMPTS_REACHED",
                        "message", exception.getMessage()
                ));
    }
}
