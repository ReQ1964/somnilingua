package req1964.somnilingua.cefr.mapper;

import req1964.somnilingua.cefr.domain.CefrLevel;
import req1964.somnilingua.cefr.dto.CefrResponse;

import java.util.function.IntUnaryOperator;
import req1964.somnilingua.shared.dto.DictionaryItem;

public class CefrMapper {

  public static CefrResponse toResponse(CefrLevel cefr) {
    return CefrResponse.builder()
        .id(cefr.getId())
        .order(cefr.getSortOrder())
        .descriptionKey(cefr.getDescriptionKey())
        .minutes(cefr.getMinutes())
        .level(cefr.getLevel())
        .words(cefr.getWords())
        .hours(convertToHours.applyAsInt(cefr.getMinutes()))
        .build();
  }

  public static DictionaryItem toDictionaryItem(CefrLevel cefr) {
    return new DictionaryItem(cefr.getId(), cefr.getLevel(), cefr.getLevel());
  }


  private static final IntUnaryOperator convertToHours = minutes -> minutes / 60;
}
