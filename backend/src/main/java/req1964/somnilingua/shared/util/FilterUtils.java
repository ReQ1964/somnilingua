package req1964.somnilingua.shared.util;

import com.querydsl.core.types.dsl.BooleanExpression;
import com.querydsl.core.types.dsl.ComparableExpression;
import com.querydsl.core.types.dsl.LiteralExpression;
import com.querydsl.core.types.dsl.SimpleExpression;
import com.querydsl.core.types.dsl.StringExpression;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;
import java.util.Collection;
import java.util.List;
import org.flywaydb.core.internal.util.StringUtils;
import req1964.somnilingua.shared.dto.DynamicFilterValue;

public class FilterUtils {

  public static BooleanExpression textFilter(StringExpression field, DynamicFilterValue filter) {
    if (filter == null || !StringUtils.hasText(filter.getValue())) {
      return null;
    }

    String value = escapeLike(filter.getValue().trim().toLowerCase());
    StringExpression lowerField = field.lower();

    return switch (filter.getKind()) {
      case STARTS_WITH -> lowerField.like(value + "%", '\\');
      case LIKE -> lowerField.like("%" + value + "%", '\\');
    };
  }

  public static <T> BooleanExpression equalFilter(SimpleExpression<T> field, T filter) {
    if (filter == null) {
      return null;
    }

    return field.eq(filter);
  }

  public static <T> BooleanExpression inFilter(SimpleExpression<T> field, Collection<T> filter) {
    if (filter == null || filter.isEmpty()) {
      return null;
    }

    return field.in(filter);
  }

  private <Y extends Comparable<? super Y>> BooleanExpression between(
      ComparableExpression<Y> field,
      Y from,
      Y to
  ) {
    if (from == null && to == null) {
      return null;
    }
    if (from == null) {
      return field.loe(to);
    }
    if (to == null) {
      return field.goe(from);
    }
    return field.between(from, to);
  }

  private static String escapeLike(String value) {
    return value
        .replace("\\", "\\\\")
        .replace("%", "\\%")
        .replace("_", "\\_");
  }

}
