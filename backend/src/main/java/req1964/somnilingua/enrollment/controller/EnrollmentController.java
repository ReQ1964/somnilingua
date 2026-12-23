package req1964.somnilingua.enrollment.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import req1964.somnilingua.enrollment.dto.CreateEnrollmentRequest;
import req1964.somnilingua.enrollment.dto.LanguageEnrollmentResponse;
import req1964.somnilingua.enrollment.dto.LanguageEnrollmentsSearchRequest;
import req1964.somnilingua.enrollment.service.EnrollmentService;
import req1964.somnilingua.language.dto.LanguageResponse;
import req1964.somnilingua.shared.dto.DictionaryItem;
import req1964.somnilingua.shared.dto.PageResponse;

@RestController
@RequestMapping("/api/enrollments")
@RequiredArgsConstructor
public class EnrollmentController {

  private final EnrollmentService enrollmentService;

  @Operation(
      summary = "Enroll user into a language",
      description = "Creates a LanguageEnrollment record linking a user and a language."
  )
  @ApiResponse(responseCode = "204", description = "Enrollment created successfully")
  @ApiResponse(responseCode = "404", description = "User or Language not found")
  @ApiResponse(responseCode = "409", description = "User already enrolled in language")
  @PostMapping
  public ResponseEntity<Void> createEnrollment(
      @Valid @RequestBody CreateEnrollmentRequest request) {
    enrollmentService.enroll(request);

    return ResponseEntity
        .status(HttpStatus.NO_CONTENT)
        .build();
  }

  @Operation(
      summary = "Get paginated list of user's enrollments",
      description = "Returns a paginated and filtered list of languages for a user."
  )
  @GetMapping("")
  public PageResponse<LanguageEnrollmentResponse> getPaginatedLanguageEnrollments(
      @Valid LanguageEnrollmentsSearchRequest request) {
    return enrollmentService.getPaginatedLanguageEnrollments(request);
  }

  @Operation(
      summary = "Get a list of languages available to choose by user",
      description = "Returns dict of available languages for a user."
  )
  @GetMapping("/dict")
  public List<DictionaryItem> getDictLanguageEnrollments() {
    return enrollmentService.getAllLanguageEnrollmentsDict();
  }

  @Operation(
      summary = "Get list of user's enrollments",
      description = "Returns a list of languages for a user."
  )
  @GetMapping("/all")
  public List<LanguageResponse> getLanguageEnrollmentsByUser() {
    return enrollmentService.getAllLanguageEnrollments();
  }
}
