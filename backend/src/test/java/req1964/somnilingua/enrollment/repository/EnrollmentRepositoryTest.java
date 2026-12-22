package req1964.somnilingua.enrollment.repository;

import static org.assertj.core.api.AssertionsForInterfaceTypes.assertThat;

import com.querydsl.core.BooleanBuilder;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import req1964.somnilingua.activity.domain.Activity;
import req1964.somnilingua.cefr.domain.CefrLevel;
import req1964.somnilingua.cefr.repository.CefrRepository;
import req1964.somnilingua.config.FlywayConfig;
import req1964.somnilingua.config.JpaConfig;
import req1964.somnilingua.config.TestContainersConfig;
import req1964.somnilingua.enrollment.domain.LanguageEnrollment;
import req1964.somnilingua.enrollment.dto.LanguageEnrollmentActivityStats;
import req1964.somnilingua.enrollment.dto.LanguageEnrollmentsSearchCriteria;
import req1964.somnilingua.enrollment.dto.LanguageEnrollmentsSearchRequestSpecifications;
import req1964.somnilingua.language.domain.Language;
import req1964.somnilingua.language.repository.LanguageRepository;
import req1964.somnilingua.shared.dto.DynamicFilterValue;
import req1964.somnilingua.shared.enums.FilterKind;
import req1964.somnilingua.shared.util.DateUtils;
import req1964.somnilingua.user.domain.User;
import req1964.somnilingua.user.repository.UserRepository;

@DataJpaTest
@Import({
    TestContainersConfig.class,
    FlywayConfig.class,
    JpaConfig.class
})
public class EnrollmentRepositoryTest {

  private LanguageEnrollment testEnrollment;

  private User user;

  @BeforeEach
  public void setUp() {
    testEnrollment = new LanguageEnrollment();

    Language testLanguage = new Language();
    testLanguage.setName("Test Language");
    testLanguage.setCode("xx");
    languageRepository.save(testLanguage);

    user = new User();
    user.setEmail("test@example.com");
    userRepository.save(user);

    Activity activity =
        Activity.createStarterActivity(testEnrollment, 30);
    testEnrollment.setActivities(List.of(activity));

    testEnrollment.setLanguage(testLanguage);
    testEnrollment.setDailyGoalMinutes(10);
    testEnrollment.setUser(user);
    enrollmentRepository.saveAndFlush(testEnrollment);
  }

  @Autowired
  private EnrollmentRepository enrollmentRepository;
  @Autowired
  UserRepository userRepository;
  @Autowired
  LanguageRepository languageRepository;
  @Autowired
  NamedParameterJdbcTemplate jdbcTemplate;
  @Autowired
  CefrRepository cefrRepository;

  @Test
  void shouldReturnCorrectStats() {
    var result = enrollmentRepository
        .findActivityStatsByLanguageEnrollmentIds(
            List.of(testEnrollment.getId()),
            DateUtils.atStartOfDay(),
            DateUtils.atEndOfDay()
        );

    assertThat(result).singleElement().satisfies(stats -> {
      assertThat(stats.todayMinutes()).isEqualTo(30L);
      assertThat(stats.totalMinutes()).isEqualTo(30L);
    });

  }

  @Test
  void shouldReturnZeroTodayMinutesWhenActivityIsOutsideDateRange() {
    jdbcTemplate.update("""
        UPDATE somnilingua.activity
        SET created_at = TIMESTAMP '2026-10-10 12:00:00'
        WHERE fk_language_enrollment_id = :language_enrollment_id
        """, Map.of("language_enrollment_id", testEnrollment.getId()));

    LocalDate today = LocalDate.of(2026, 10, 11);
    List<LanguageEnrollmentActivityStats> result = enrollmentRepository
        .findActivityStatsByLanguageEnrollmentIds(
            List.of(testEnrollment.getId()),
            DateUtils.atStartOfDay(today),
            DateUtils.atEndOfDay(today)
        );

    assertThat(result).singleElement().satisfies(stats -> {
      assertThat(stats.todayMinutes()).isZero();
      assertThat(stats.totalMinutes()).isEqualTo(30L);
    });

  }

  @Test
  void shouldReturnFilteredDataWhenFiltersArePassed() {
    Language german = language("de");
    Language spanish = language("es");
    enrollment(german, 10, 3000);
    enrollment(spanish, 10, 3000);

    LanguageEnrollmentsSearchCriteria criteria = new LanguageEnrollmentsSearchCriteria();
    criteria.setName(
        DynamicFilterValue.builder().value("German").kind(FilterKind.STARTS_WITH).build());

    assertThat(search(criteria))
        .extracting(enrollment -> enrollment.getLanguage().getCode())
        .containsExactly("de");
  }

  @Test
  void shouldReturnFilteredDataWhenLanguageIdsArePassed() {
    Language german = language("de");
    Language spanish = language("es");
    enrollment(german, 10, 3000);
    enrollment(spanish, 10, 3000);

    LanguageEnrollmentsSearchCriteria criteria = new LanguageEnrollmentsSearchCriteria();
    criteria.setLanguageIds(List.of(german.getId()));

    assertThat(search(criteria))
        .extracting(enrollment -> enrollment.getLanguage().getCode())
        .containsExactly("de");
  }

  @Test
  void shouldReturnFilteredDataWhenHasActivityTodayIsPassed() {
    Language german = language("de");
    Language spanish = language("es");
    enrollment(german, 10, 3000);
    LanguageEnrollment pastEnrollment = enrollment(spanish, 10, 3000);
    moveActivitiesOutsideToday(pastEnrollment);

    LanguageEnrollmentsSearchCriteria criteria = new LanguageEnrollmentsSearchCriteria();
    criteria.setHasActivityToday(true);

    assertThat(search(criteria))
        .extracting(enrollment -> enrollment.getLanguage().getCode())
        .containsExactlyInAnyOrder("xx", "de");
  }

  @Test
  void shouldReturnFilteredDataWhenCefrLevelIsPassed() {
    Language german = language("de");
    Language spanish = language("es");
    CefrLevel b2 = cefrLevel("B2");
    enrollment(german, 10, b2.getMinutes());
    enrollment(spanish, 10, 3000);

    LanguageEnrollmentsSearchCriteria criteria = new LanguageEnrollmentsSearchCriteria();
    criteria.setCurrentLevels(List.of(b2.getLevel()));

    assertThat(search(criteria))
        .extracting(enrollment -> enrollment.getLanguage().getCode())
        .containsExactly("de");
  }

  @Test
  void shouldReturnFilteredDataWhenHasGoalTodayIsPassed() {
    Language german = language("de");
    Language spanish = language("es");
    enrollment(spanish, 10, 5);
    enrollment(german, 10, 3000);

    LanguageEnrollmentsSearchCriteria criteria = new LanguageEnrollmentsSearchCriteria();
    criteria.setGoalDoneToday(true);

    assertThat(search(criteria))
        .extracting(enrollment -> enrollment.getLanguage().getCode())
        .containsExactlyInAnyOrder("xx", "de");
  }

  @Test
  void shouldReturnFilteredDataWhenCombinedFiltersArePassed() {
    Language german = language("de");
    Language french = language("fr");
    Language spanish = language("es");
    CefrLevel b2 = cefrLevel("B2");

    enrollment(german, 10, b2.getMinutes());
    enrollment(french, 10, 5);
    enrollment(spanish, 10, b2.getMinutes());

    LanguageEnrollmentsSearchCriteria criteria = new LanguageEnrollmentsSearchCriteria();
    criteria.setLanguageIds(List.of(german.getId(), french.getId()));
    criteria.setCurrentLevels(List.of(b2.getLevel()));
    criteria.setGoalDoneToday(true);
    criteria.setHasActivityToday(true);

    assertThat(search(criteria))
        .extracting(enrollment -> enrollment.getLanguage().getCode())
        .containsExactly("de");
  }

  @Test
  void shouldReturnAllUserEnrollmentsWhenNoFiltersArePassed() {
    Language german = language("de");
    Language spanish = language("es");
    Language french = language("fr");
    enrollment(german, 10, 3000);
    enrollment(spanish, 10, 5);

    User otherUser = new User();
    otherUser.setEmail("other@example.com");
    userRepository.save(otherUser);
    enrollment(otherUser, french, 10, 3000);

    assertThat(search(new LanguageEnrollmentsSearchCriteria()))
        .extracting(enrollment -> enrollment.getLanguage().getCode())
        .containsExactlyInAnyOrder("xx", "de", "es");
  }

  private Language language(String code) {
    return languageRepository.findByCode(code).orElseThrow();
  }

  private CefrLevel cefrLevel(String level) {
    return cefrRepository.findAllByOrderBySortOrderAsc().stream()
        .filter(item -> level.equals(item.getLevel()))
        .findFirst()
        .orElseThrow();
  }

  private LanguageEnrollment enrollment(Language language, int dailyGoalMinutes, int starterMinutes) {
    return enrollment(user, language, dailyGoalMinutes, starterMinutes);
  }

  private LanguageEnrollment enrollment(
      User owner,
      Language language,
      int dailyGoalMinutes,
      int starterMinutes
  ) {
    LanguageEnrollment enrollment = new LanguageEnrollment();
    enrollment.setUser(owner);
    enrollment.setLanguage(language);
    enrollment.setDailyGoalMinutes(dailyGoalMinutes);
    enrollment.setActivities(List.of(Activity.createStarterActivity(enrollment, starterMinutes)));
    return enrollmentRepository.saveAndFlush(enrollment);
  }

  private Iterable<LanguageEnrollment> search(LanguageEnrollmentsSearchCriteria criteria) {
    BooleanBuilder specs = LanguageEnrollmentsSearchRequestSpecifications.build(
        criteria,
        cefrRepository.findAllByOrderBySortOrderAsc(),
        user
    );
    return enrollmentRepository.findAll(specs);
  }

  private void moveActivitiesOutsideToday(LanguageEnrollment enrollment) {
    jdbcTemplate.update("""
        UPDATE somnilingua.activity
        SET created_at = TIMESTAMP '2026-10-10 12:00:00'
        WHERE fk_language_enrollment_id = :language_enrollment_id
        """, Map.of("language_enrollment_id", enrollment.getId()));
  }
}
