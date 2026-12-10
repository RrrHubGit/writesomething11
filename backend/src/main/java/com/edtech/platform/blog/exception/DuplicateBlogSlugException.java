
package com.edtech.platform.blog.exception;

public class DuplicateBlogSlugException extends RuntimeException {

    public DuplicateBlogSlugException(String message) {
        super(message);
    }
}
