package req1964.somnilingua.shared.util;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;

public class DateUtils {


  public static Instant atStartOfDay(LocalDate localDate) {
    return localDate
        .atStartOfDay(ZoneOffset.UTC)
        .toInstant();
  }

  public static Instant atStartOfDay() {
    return LocalDate.now(ZoneOffset.UTC)
        .atStartOfDay(ZoneOffset.UTC)
        .toInstant();
  }

  public static Instant atEndOfDay(LocalDate localDate) {
    return localDate
        .plusDays(1)
        .atStartOfDay(ZoneOffset.UTC)
        .toInstant();
  }

  public static Instant atEndOfDay() {
    return LocalDate.now(ZoneOffset.UTC)
        .plusDays(1)
        .atStartOfDay(ZoneOffset.UTC)
        .toInstant();
  }


}
