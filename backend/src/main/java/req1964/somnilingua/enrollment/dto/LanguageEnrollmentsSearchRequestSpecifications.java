package req1964.somnilingua.enrollment.dto;

import static req1964.somnilingua.shared.util.FilterUtils.inFilter;
import static req1964.somnilingua.shared.util.FilterUtils.textFilter;

import com.querydsl.core.BooleanBuilder;
import com.querydsl.core.types.dsl.BooleanExpression;
import com.querydsl.core.types.dsl.Expressions;
import com.querydsl.jpa.JPAExpressions;
import com.querydsl.jpa.JPQLSubQuery;
import java.time.Instant;
import java.util.List;
import req1964.somnilingua.activity.domain.QActivity;
import req1964.somnilingua.cefr.domain.CefrLevel;
import req1964.somnilingua.enrollment.domain.QLanguageEnrollment;
import req1964.somnilingua.shared.util.DateUtils;
import req1964.somnilingua.user.domain.User;

public class LanguageEnrollmentsSearchRequestSpecifications {

  public static BooleanBuilder build(
      LanguageEnrollmentsSearchCriteria criteria, List<CefrLevel> cefrLevels, User user) {

    BooleanBuilder b = new BooleanBuilder();
    QLanguageEnrollment qLanguageEnrollment = QLanguageEnrollment.languageEnrollment;

    b.and(qLanguageEnrollment.user.eq(user));

    if (criteria != null) {
      b.and(textFilter(qLanguageEnrollment.language.name, criteria.getName()));
      b.and(inFilter(qLanguageEnrollment.language.id, criteria.getLanguageIds()));
      b.and(hasActivityToday(criteria.getHasActivityToday(), qLanguageEnrollment,
          DateUtils.atStartOfDay(), DateUtils.atEndOfDay()));
      b.and(hasReachedGoalToday(criteria.getGoalDoneToday(), qLanguageEnrollment,
          DateUtils.atStartOfDay(), DateUtils.atEndOfDay()));
      b.and(currentLevelsIn(criteria.getCurrentLevels(), cefrLevels, qLanguageEnrollment));
      b.and(minProgressPercentage(criteria.getMinProgressPercent(), cefrLevels,
          qLanguageEnrollment));
      b.and(maxProgressPercentage(criteria.getMaxProgressPercent(), cefrLevels,
          qLanguageEnrollment));
    }

    return b;
  }

  private static BooleanExpression hasActivityToday(
      Boolean value,
      QLanguageEnrollment languageEnrollment,
      Instant startOfDay,
      Instant endOfDay
  ) {
    if (value == null) {
      return null;
    }
    QActivity activity = new QActivity("activityToday");

    BooleanExpression exists = JPAExpressions.selectOne()
        .from(activity)
        .where(activity.languageEnrollment.eq(languageEnrollment),
            activity.createdAt.goe(startOfDay),
            activity.createdAt.lt(endOfDay))
        .exists();

    return value ? exists : exists.not();
  }

  private static BooleanExpression hasReachedGoalToday(
      Boolean value,
      QLanguageEnrollment languageEnrollment,
      Instant startOfDay,
      Instant endOfDay
  ) {
    if (value == null) {
      return null;
    }
    QActivity activity = new QActivity("activityGoalToday");

    JPQLSubQuery<Long> totalMinutes = JPAExpressions.select(activity.minutes.sumLong().coalesce(0L))
        .from(activity)
        .where(activity.languageEnrollment.eq(languageEnrollment),
            activity.createdAt.goe(startOfDay),
            activity.createdAt.lt(endOfDay));

    BooleanExpression reached = totalMinutes.goe(languageEnrollment.dailyGoalMinutes.longValue());

    return value ? reached : reached.not();
  }

  private static BooleanBuilder minProgressPercentage(
      Integer minProgressPercent,
      List<CefrLevel> cefrLevels,
      QLanguageEnrollment languageEnrollment
  ) {
    if (minProgressPercent == null) {
      return null;
    }

    QActivity activity = new QActivity("activityProgressPercentage");

    JPQLSubQuery<Long> totalMinutes = JPAExpressions
        .select(activity.minutes.sumLong().coalesce(0L))
        .from(activity)
        .where(activity.languageEnrollment.eq(languageEnrollment));

    BooleanBuilder ranges = new BooleanBuilder();

    for (int i = 0; cefrLevels.size() > i; i++) {
      CefrLevel level = cefrLevels.get(i);
      boolean isLast = i == cefrLevels.size() - 1;

      if (isLast) {
        if (minProgressPercent <= 100) {
          ranges.or(totalMinutes.goe((long) level.getMinutes()));
        }
        continue;
      }

      CefrLevel next = cefrLevels.get(i + 1);
      long start = level.getMinutes();
      long range = next.getMinutes() - start;
      long completedNeeded = (minProgressPercent * range + 99) / 100;
      long from = start + completedNeeded;
      long to = next.getMinutes() - 1L;

      if (from <= to) {
        ranges.or(totalMinutes.goe(from).and(totalMinutes.loe(to)));
      }

    }
    return ranges.hasValue() ? ranges : new BooleanBuilder(Expressions.FALSE);
  }

  private static BooleanBuilder maxProgressPercentage(
      Integer maxProgressPercent,
      List<CefrLevel> cefrLevels,
      QLanguageEnrollment languageEnrollment
  ) {
    if (maxProgressPercent == null) {
      return null;
    }

    QActivity activity = new QActivity("activityMaxProgressPercentage");

    JPQLSubQuery<Long> totalMinutes = JPAExpressions
        .select(activity.minutes.sumLong().coalesce(0L))
        .from(activity)
        .where(activity.languageEnrollment.eq(languageEnrollment));

    BooleanBuilder ranges = new BooleanBuilder();

    for (int i = 0; cefrLevels.size() > i; i++) {
      CefrLevel level = cefrLevels.get(i);
      boolean isLast = i == cefrLevels.size() - 1;

      if (isLast) {
        if (maxProgressPercent >= 100) {
          ranges.or(totalMinutes.goe((long) level.getMinutes()));
        }
        continue;
      }

      CefrLevel next = cefrLevels.get(i + 1);
      long start = level.getMinutes();
      long range = next.getMinutes() - start;
      long completedMax = ((maxProgressPercent + 1) * range - 1) / 100;
      long to = Math.min(start + completedMax, next.getMinutes() - 1L);

      if (start <= to) {
        ranges.or(totalMinutes.goe(start).and(totalMinutes.loe(to)));
      }
    }
    return ranges.hasValue() ? ranges : new BooleanBuilder(Expressions.FALSE);
  }

  private static BooleanBuilder currentLevelsIn(
      List<String> levels,
      List<CefrLevel> cefrLevels,
      QLanguageEnrollment languageEnrollment
  ) {
    if (levels == null || levels.isEmpty()) {
      return null;
    }

    QActivity activity = new QActivity("activityLevels");

    JPQLSubQuery<Long> totalMinutes = JPAExpressions
        .select(activity.minutes.sumLong().coalesce(0L))
        .from(activity)
        .where(activity.languageEnrollment.eq(languageEnrollment));

    BooleanBuilder ranges = new BooleanBuilder();

    for (int i = 0; cefrLevels.size() > i; i++) {
      CefrLevel level = cefrLevels.get(i);

      if (!levels.contains(level.getLevel())) {
        continue;
      }

      boolean isLast = i == cefrLevels.size() - 1;

      if (isLast) {
        ranges.or(totalMinutes.goe((long) level.getMinutes()));
      } else {
        CefrLevel next = cefrLevels.get(i + 1);
        long from = level.getMinutes();
        long to = next.getMinutes() - 1L;
        ranges.or(totalMinutes.goe(from).and(totalMinutes.loe(to)));
      }
    }
    return ranges.hasValue() ? ranges : new BooleanBuilder(Expressions.FALSE);
  }

}
