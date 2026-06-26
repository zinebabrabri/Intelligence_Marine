class EcoRiskError(Exception):
    def __init__(self, code: str, message: str, status_code: int = 400):
        self.code = code
        self.message = message
        self.status_code = status_code
        super().__init__(self.message)


class ModelNotFoundError(EcoRiskError):
    def __init__(self):
        super().__init__(
            code="MODEL_NOT_FOUND",
            message="Le modèle de prédiction est introuvable.",
            status_code=503,
        )


class ModelNotLoadedError(EcoRiskError):
    def __init__(self):
        super().__init__(
            code="MODEL_NOT_LOADED",
            message="Le modèle n'a pas pu être chargé.",
            status_code=503,
        )


class InvalidInputError(EcoRiskError):
    def __init__(self, detail: str):
        super().__init__(
            code="INVALID_INPUT",
            message=detail,
            status_code=422,
        )


class FileValidationError(EcoRiskError):
    def __init__(self, detail: str):
        super().__init__(
            code="FILE_VALIDATION_ERROR",
            message=detail,
            status_code=400,
        )


class DatasetNotFoundError(EcoRiskError):
    def __init__(self):
        super().__init__(
            code="DATASET_NOT_FOUND",
            message="Le fichier de données est introuvable.",
            status_code=404,
        )


class PredictionNotFoundError(EcoRiskError):
    def __init__(self):
        super().__init__(
            code="PREDICTION_NOT_FOUND",
            message="Prédiction introuvable.",
            status_code=404,
        )


class ReportGenerationError(EcoRiskError):
    def __init__(self, detail: str):
        super().__init__(
            code="REPORT_GENERATION_ERROR",
            message=detail,
            status_code=500,
        )
