
package com.edtech.platform.course.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public class CourseRequest {

    @NotBlank(message = "Course title is required")
    @Size(max = 150)
    private String title;

    private String description;

    @NotBlank(message = "Category is required")
    @Size(max = 100)
    private String category;

    @NotBlank(message = "Level is required")
    @Pattern(
        regexp = "BEGINNER|INTERMEDIATE|ADVANCED",
        message = "Level must be BEGINNER, INTERMEDIATE, or ADVANCED"
    )
    private String level;

    @NotNull(message = "Price is required")
    @DecimalMin(value = "0.00", message = "Price cannot be negative")
    @Digits(integer = 8, fraction = 2)
    private BigDecimal price;

    private boolean published = false;

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getLevel() {
        return level;
    }

    public void setLevel(String level) {
        this.level = level;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public boolean isPublished() {
        return published;
    }

    public void setPublished(boolean published) {
        this.published = published;
    }
}
