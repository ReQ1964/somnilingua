package req1964.somnilingua.shared.dto;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Element słownikowy")
public record DictionaryItem(@Schema(requiredMode = Schema.RequiredMode.REQUIRED)
                             Long id,

                             @Schema(requiredMode = Schema.RequiredMode.REQUIRED)
                             String name,

                             @Schema(requiredMode = Schema.RequiredMode.REQUIRED)
                             String value) {


}
