package req1964.somnilingua.enrollment.repository;

import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.querydsl.QuerydslPredicateExecutor;
import org.springframework.stereotype.Repository;
import req1964.somnilingua.enrollment.domain.LanguageEnrollment;
import req1964.somnilingua.enrollment.dto.LanguageEnrollmentActivityStats;
import req1964.somnilingua.language.domain.Language;
import req1964.somnilingua.user.domain.User;

@Repository
public interface EnrollmentRepository extends JpaRepository<LanguageEnrollment, Long>,
    QuerydslPredicateExecutor<LanguageEnrollment> {

  boolean existsByUserAndLanguage(User user, Language language);

  List<LanguageEnrollment> findAllByUser(User user);

  @Query("""
      SELECT new req1964.somnilingua.enrollment.dto.LanguageEnrollmentActivityStats(
          a.languageEnrollment.id,
          COALESCE(SUM(CASE
              WHEN a.createdAt >= :startOfDay AND a.createdAt < :endOfDay
              THEN a.minutes ELSE 0
          END), 0L),
          COALESCE(SUM(a.minutes), 0L)
      )
          FROM Activity a
          WHERE a.languageEnrollment.id IN (:ids)
          GROUP BY a.languageEnrollment.id
      """)
  List<LanguageEnrollmentActivityStats> findActivityStatsByLanguageEnrollmentIds(List<Long> ids,
      Instant startOfDay, Instant endOfDay);
}
