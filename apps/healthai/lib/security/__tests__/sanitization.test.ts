/**
 * Unit Tests for Input Sanitization
 *
 * Tests XSS protection, SQL injection prevention, and input sanitization
 */

import { describe, it, expect } from "vitest";
import {
  sanitizeString,
  sanitizeEmail,
  sanitizePhone,
  sanitizeUrl,
  sanitizeHtml,
  sanitizeSqlInput,
  containsXssPatterns,
  containsSqlInjectionPatterns,
  sanitizeLeadFormData,
  sanitizeNewsletterFormData,
} from "../sanitization";

describe("sanitizeString", () => {
  it("should escape HTML special characters", () => {
    const input = '<script>alert("XSS")</script>';
    const result = sanitizeString(input);
    expect(result).not.toContain("<script>");
    expect(result).toContain("&lt;");
    expect(result).toContain("&gt;");
  });

  it("should remove script tags", () => {
    const input = "Hello <script>alert(1)</script> World";
    const result = sanitizeString(input);
    expect(result).not.toContain("<script>");
    expect(result).not.toContain("</script>");
  });

  it("should remove event handlers", () => {
    const input = '<div onclick="alert(1)">Click me</div>';
    const result = sanitizeString(input);
    expect(result).not.toContain("onclick=");
  });

  it("should block javascript: protocol", () => {
    const input = "javascript:alert(1)";
    const result = sanitizeString(input);
    expect(result).not.toContain("javascript:");
  });

  it("should handle normal text without modification", () => {
    const input = "Hello World";
    const result = sanitizeString(input);
    expect(result).toBe("Hello World");
  });
});

describe("sanitizeEmail", () => {
  it("should convert email to lowercase", () => {
    const input = "Test@Example.COM";
    const result = sanitizeEmail(input);
    expect(result).toBe("test@example.com");
  });

  it("should remove invalid characters", () => {
    const input = "test<script>@example.com";
    const result = sanitizeEmail(input);
    expect(result).not.toContain("<script>");
  });

  it("should return empty string for invalid email", () => {
    const input = "not-an-email";
    const result = sanitizeEmail(input);
    expect(result).toBe("");
  });

  it("should accept valid email addresses", () => {
    const input = "user@example.com";
    const result = sanitizeEmail(input);
    expect(result).toBe("user@example.com");
  });
});

describe("sanitizePhone", () => {
  it("should keep valid phone characters", () => {
    const input = "+1 (555) 123-4567";
    const result = sanitizePhone(input);
    expect(result).toContain("+1");
    expect(result).toContain("555");
  });

  it("should remove invalid characters", () => {
    const input = "+1<script>555</script>1234567";
    const result = sanitizePhone(input);
    expect(result).not.toContain("<script>");
  });

  it("should handle empty input", () => {
    const input = "";
    const result = sanitizePhone(input);
    expect(result).toBe("");
  });
});

describe("sanitizeUrl", () => {
  it("should allow https URLs", () => {
    const input = "https://example.com";
    const result = sanitizeUrl(input);
    expect(result).toBe("https://example.com");
  });

  it("should block javascript: protocol", () => {
    const input = "javascript:alert(1)";
    const result = sanitizeUrl(input);
    expect(result).toBe("");
  });

  it("should block data: protocol", () => {
    const input = "data:text/html,<script>alert(1)</script>";
    const result = sanitizeUrl(input);
    expect(result).toBe("");
  });

  it("should allow mailto: protocol", () => {
    const input = "mailto:test@example.com";
    const result = sanitizeUrl(input);
    expect(result).toBe("mailto:test@example.com");
  });
});

describe("sanitizeHtml", () => {
  it("should strip all HTML tags", () => {
    const input = "<p>Hello <strong>World</strong></p>";
    const result = sanitizeHtml(input);
    expect(result).not.toContain("<p>");
    expect(result).not.toContain("<strong>");
    expect(result).toContain("Hello");
    expect(result).toContain("World");
  });

  it("should handle script tags", () => {
    const input = "<script>alert(1)</script>Hello";
    const result = sanitizeHtml(input);
    expect(result).not.toContain("<script>");
    expect(result).toContain("Hello");
  });
});

describe("sanitizeSqlInput", () => {
  it("should escape single quotes", () => {
    const input = "admin' OR '1'='1";
    const result = sanitizeSqlInput(input);
    expect(result).toContain("''");
  });

  it("should remove SQL comment markers", () => {
    const input = "admin-- comment";
    const result = sanitizeSqlInput(input);
    expect(result).not.toContain("--");
  });

  it("should remove semicolons", () => {
    const input = "admin; DROP TABLE users";
    const result = sanitizeSqlInput(input);
    expect(result).not.toContain(";");
  });

  it("should remove SQL keywords in suspicious patterns", () => {
    const input = "DROP TABLE users";
    const result = sanitizeSqlInput(input);
    expect(result).not.toContain("DROP TABLE");
  });
});

describe("containsXssPatterns", () => {
  it("should detect script tags", () => {
    const input = "<script>alert(1)</script>";
    expect(containsXssPatterns(input)).toBe(true);
  });

  it("should detect javascript: protocol", () => {
    const input = "javascript:alert(1)";
    expect(containsXssPatterns(input)).toBe(true);
  });

  it("should detect event handlers", () => {
    const input = 'onclick="alert(1)"';
    expect(containsXssPatterns(input)).toBe(true);
  });

  it("should not flag normal text", () => {
    const input = "Hello World";
    expect(containsXssPatterns(input)).toBe(false);
  });
});

describe("containsSqlInjectionPatterns", () => {
  it("should detect OR 1=1 pattern", () => {
    const input = "admin' OR 1=1--";
    expect(containsSqlInjectionPatterns(input)).toBe(true);
  });

  it("should detect UNION SELECT", () => {
    const input = "UNION SELECT * FROM users";
    expect(containsSqlInjectionPatterns(input)).toBe(true);
  });

  it("should detect DROP TABLE", () => {
    const input = "DROP TABLE users";
    expect(containsSqlInjectionPatterns(input)).toBe(true);
  });

  it("should not flag normal text", () => {
    const input = "Hello World";
    expect(containsSqlInjectionPatterns(input)).toBe(false);
  });
});

describe("sanitizeLeadFormData", () => {
  it("should sanitize all fields", () => {
    const input = {
      name: "<script>alert(1)</script>John",
      email: "TEST@EXAMPLE.COM",
      phone: "+1<script>555</script>1234567",
      organizationType: "hospital",
      organizationName: "<b>Test Hospital</b>",
      message: "<p>Hello <script>alert(1)</script></p>",
    };

    const result = sanitizeLeadFormData(input);

    expect(result.name).not.toContain("<script>");
    expect(result.email).toBe("test@example.com");
    expect(result.phone).not.toContain("<script>");
    expect(result.organizationName).not.toContain("<b>");
    expect(result.message).not.toContain("<p>");
    expect(result.message).not.toContain("<script>");
  });

  it("should handle optional fields", () => {
    const input = {
      name: "John Doe",
      email: "john@example.com",
    };

    const result = sanitizeLeadFormData(input);

    expect(result.name).toBe("John Doe");
    expect(result.email).toBe("john@example.com");
    expect(result.phone).toBeUndefined();
    expect(result.organizationName).toBeUndefined();
    expect(result.message).toBeUndefined();
  });
});

describe("sanitizeNewsletterFormData", () => {
  it("should sanitize email and name", () => {
    const input = {
      email: "TEST@EXAMPLE.COM",
      name: "<script>alert(1)</script>John",
    };

    const result = sanitizeNewsletterFormData(input);

    expect(result.email).toBe("test@example.com");
    expect(result.name).not.toContain("<script>");
  });

  it("should handle optional name", () => {
    const input = {
      email: "test@example.com",
    };

    const result = sanitizeNewsletterFormData(input);

    expect(result.email).toBe("test@example.com");
    expect(result.name).toBeUndefined();
  });
});
