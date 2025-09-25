// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import { IReceptionController } from "./IReceptionController.sol";

/// @notice 제안서에 대한 프론트엔드에서 필요한 최소한의 기능을 정의합니다
interface IReceptionControllerV2 is IReceptionController {
    function createParticipantPart(bytes32 proposalId, uint256 startIndex, uint256 endIndex) external;
}
