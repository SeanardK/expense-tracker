from flask import request
from pydantic import BaseModel, ConfigDict, ValidationError
from pydantic.alias_generators import to_camel

from app.shared.http import ApiError


class Input(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, extra="ignore")


def validate[Model: Input](model: type[Model], data: object) -> Model:
    try:
        return model.model_validate(data)
    except ValidationError as error:
        fields: dict[str, str] = {}
        for item in error.errors():
            name = str(item["loc"][0]) if item["loc"] else "input"
            if item["type"] == "missing":
                message = "This field is required."
            elif item["type"] == "value_error":
                message = item["msg"].removeprefix("Value error, ")
            else:
                message = "This value is not valid."
            fields.setdefault(name, message)
        raise ApiError(422, "Check the highlighted fields.", fields) from None


def body[Model: Input](model: type[Model]) -> Model:
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        raise ApiError(400, "Send a JSON object.")
    return validate(model, data)


def query[Model: Input](model: type[Model]) -> Model:
    return validate(model, request.args.to_dict())
