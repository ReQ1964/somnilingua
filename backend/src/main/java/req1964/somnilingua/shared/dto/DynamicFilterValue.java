package req1964.somnilingua.shared.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import req1964.somnilingua.shared.enums.FilterKind;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DynamicFilterValue {

  @NotNull
  private String value;

  @NotNull
  private FilterKind kind;
}
