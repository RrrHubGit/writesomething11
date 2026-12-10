
package com.edtech.platform.blog.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class BlogTagRequest {

    @NotBlank(message = "Tag name is required")
    @Size(max = 60)
    private String name;

    public BlogTagRequest() {
    }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
}
