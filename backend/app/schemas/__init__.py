"""
Pydantic schemas package (3 Pilar Inti AGOS Smart Diagnostik).
"""

from app.schemas.user import UserBase, UserCreate, UserUpdate, UserResponse
from app.schemas.vehicle import (
    CustomerBase, CustomerCreate, CustomerUpdate, CustomerResponse,
    VehicleBase, VehicleCreate, VehicleUpdate, VehicleResponse,
)
from app.schemas.diagnostic import (
    FaultCategoryBase, FaultCategoryCreate, FaultCategoryResponse,
    FaultHistoryBase, FaultHistoryCreate, FaultHistoryUpdate, FaultHistoryResponse,
    FaultCheckpointBase, FaultCheckpointCreate, FaultCheckpointResponse,
    SymptomCheckpointLinkBase, SymptomCheckpointLinkCreate, SymptomCheckpointLinkResponse,
)
from app.schemas.manual import (
    RepairManualBase, RepairManualCreate, RepairManualUpdate, RepairManualResponse,
    WiringDiagramBase, WiringDiagramCreate, WiringDiagramResponse,
    DTCCodeBase, DTCCodeCreate, DTCCodeResponse,
    SensorSpecBase, SensorSpecCreate, SensorSpecResponse,
)

__all__ = [
    "UserBase", "UserCreate", "UserUpdate", "UserResponse",
    "CustomerBase", "CustomerCreate", "CustomerUpdate", "CustomerResponse",
    "VehicleBase", "VehicleCreate", "VehicleUpdate", "VehicleResponse",
    "FaultCategoryBase", "FaultCategoryCreate", "FaultCategoryResponse",
    "FaultHistoryBase", "FaultHistoryCreate", "FaultHistoryUpdate", "FaultHistoryResponse",
    "FaultCheckpointBase", "FaultCheckpointCreate", "FaultCheckpointResponse",
    "SymptomCheckpointLinkBase", "SymptomCheckpointLinkCreate", "SymptomCheckpointLinkResponse",
    "RepairManualBase", "RepairManualCreate", "RepairManualUpdate", "RepairManualResponse",
    "WiringDiagramBase", "WiringDiagramCreate", "WiringDiagramResponse",
    "DTCCodeBase", "DTCCodeCreate", "DTCCodeResponse",
    "SensorSpecBase", "SensorSpecCreate", "SensorSpecResponse",
]
