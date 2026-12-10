package com.edtech.platform.article.exception;

public class ArticleAccessDeniedException extends RuntimeException {
    public ArticleAccessDeniedException(String message) {
        super(message);
    }
}
