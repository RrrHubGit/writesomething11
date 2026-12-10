package com.edtech.platform.quiz.service;

public class QuizTimeExpiredException extends RuntimeException {

    public QuizTimeExpiredException(String message) {
        super(message);
    }
}