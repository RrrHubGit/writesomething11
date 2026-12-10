package com.edtech.platform.quiz.service;

public class QuizMaxAttemptsReachedException extends RuntimeException {

    public QuizMaxAttemptsReachedException(String message) {
        super(message);
    }
}