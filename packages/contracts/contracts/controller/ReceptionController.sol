// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.2;

import "./IReceptionController.sol";

import "../storage/IProposalStorage.sol";
import "../storage/IAssessmentStorage.sol";
import "../storage/IParticipantStorage.sol";
import "../storage/IVoteStorage.sol";
import "../component/Component.sol";

import "../lib/VoteraConst.sol";

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

/// @notice 제안서에 대한 프론트엔드에서 필요한 기능을 제공한다.
contract ReceptionController is Initializable, OwnableUpgradeable, UUPSUpgradeable, Component, IReceptionController {
    // ================ Storage layout V1 ================

    /// @dev 향후 스토리지 확장을 위한 gap
    uint256[50] private __gap;

    /// @notice 초기화 한다
    /// @param addr AddressStorage 의 주소
    function initialize(address addr) external initializer {
        require(addr != address(0x0), "1001");
        addressStorage = AddressStorage(addr);
        addressStorage.setAddress(VoteraConst.RECEPTION_CONTROLLER_ID(), address(this));
        __UUPSUpgradeable_init();
        __Ownable_init_unchained();
    }

    function _authorizeUpgrade(address newImplementation) internal virtual override {
        require(_msgSender() == owner(), "1128");
        require(newImplementation != address(0), "1129");
    }

    /// @notice 사용가능한 제안아이디인지 확인해 준다
    /// @param proposalId 제안아이디
    function isAvailableProposalId(bytes32 proposalId) external view override returns (bool) {
        return getProposalStorage().isAvailableProposalId(proposalId);
    }

    /// @notice 제안을 생성한다
    /// @param data 제안 생성 정보
    function createProposal(ProposalCreateData calldata data) external payable override whenNotPaused {
        uint256 appropriateFee;
        if (data.proposalType == IProposalStorage.ProposalType.SYSTEM) {
            IParamStorage.ParamValue memory value = getParamStorage().getSystemProposalFee();
            appropriateFee = value.value / value.multiple;
        } else {
            IParamStorage.ParamValue memory value = getParamStorage().getFundProposalFee();
            appropriateFee = (data.fundAmount * value.value) / value.multiple;
        }
        require(msg.value >= appropriateFee, "1150");
        require(getParticipantStorage().isParticipant(msg.sender), "1121");
        payable(address(getIssuedContract())).transfer(msg.value);
        IProposalStorage.ProposalCreateData memory createData;
        createData.proposalType = data.proposalType;
        createData.title = data.title;
        createData.description = data.description;
        createData.proposalId = data.proposalId;
        createData.fundAmount = data.fundAmount;
        createData.assessmentPeriod = data.assessmentPeriod;
        createData.votePeriod = data.votePeriod;
        createData.documentId = data.documentId;
        createData.proposer = msg.sender;
        createData.systemType = data.systemType;
        createData.params = new IProposalStorage.SystemProposalParam[](data.params.length);
        for (uint256 idx = 0; idx < data.params.length; idx++) {
            createData.params[idx] = data.params[idx];
        }

        getParticipantStorage().createParticipant(createData.proposalId);
        if (data.proposalType == IProposalStorage.ProposalType.FUND) {
            getEvaluatorStorage().createEvaluator(createData.proposalId);
            getAssessmentStorage().createAssessment(createData.proposalId);
        }
        getProposalStorage().createProposal(createData);
        getVoteStorage().createVote(createData.proposalId);
    }

    /// @notice 제안아이디에 해당하는 제안정보를 제공한다
    /// @param proposalId 제안아이디
    function getProposal(bytes32 proposalId) external view override returns (IProposalStorage.ProposalData memory) {
        return getProposalStorage().getProposal(proposalId);
    }

    /// @notice 제안 인덱스에 해당하는 제안정보를 제공한다
    /// @param idx 인덱스
    /// @param sortType 정렬방식
    function getProposalByIndex(
        uint256 idx,
        SortType sortType
    ) external view override returns (IProposalStorage.ProposalData memory) {
        return getProposalStorage().getProposalByIndex(idx, sortType);
    }

    /// @notice 모든 제안정보들을 중 요청한 범위에 존재하는 제안정보들을 제공한다
    /// @param startIndex 시작 인덱스
    /// @param endIndex 마지막 인덱스
    /// @param sortType 정렬방식
    function getProposalList(
        uint256 startIndex,
        uint256 endIndex,
        SortType sortType
    ) external view override returns (IProposalStorage.ProposalData[] memory) {
        return getProposalStorage().getProposalList(startIndex, endIndex, sortType);
    }

    /// @notice 모든 제안정보들의 갯수를 제공한다
    function getLength() external view override returns (uint256) {
        return getProposalStorage().getLength();
    }

    /// @notice 제안의 다음단계로의 진입을 체크한다
    /// @param proposalId 제안아이디
    function transition(bytes32 proposalId) external override whenNotPaused {
        getProposalStorage().transition(proposalId);
    }

    /// @notice 제안의 상태를 제공한다
    /// @param proposalId 제안아이디
    function getStates(bytes32 proposalId) external view override returns (IProposalStorage.ProposalStates) {
        return getProposalStorage().getStates(proposalId);
    }

    /// @notice 제안의 기간을 제공한다
    /// @param proposalId 제안아이디
    function getPeriod(bytes32 proposalId) external view override returns (IProposalStorage.ProposalPeriod) {
        return getProposalStorage().getPeriod(proposalId);
    }

    /// @notice 제안이 기간이 전환된 후의 기간을 제공한다
    /// @param proposalId 제안아이디
    function getPeriodToTransition(
        bytes32 proposalId
    ) external view override returns (IProposalStorage.ProposalPeriod) {
        return getProposalStorage().getPeriodToTransition(proposalId);
    }
}
