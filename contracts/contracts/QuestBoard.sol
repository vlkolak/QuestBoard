// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title QuestBoard — Community quests with on-chain completion proof
contract QuestBoard {
    struct Quest {
        uint256 id;
        address creator;
        string title;
        string description;
        string[] steps;
        uint256 completedCount;
        uint256 createdAt;
        bool active;
    }

    Quest[] public quests;
    mapping(uint256 => mapping(address => uint256)) public progress; // questId => user => steps completed
    mapping(uint256 => mapping(address => bool)) public completed;   // questId => user => fully done

    event QuestCreated(uint256 indexed id, address indexed creator, string title, uint256 steps);
    event StepCompleted(uint256 indexed questId, address indexed user, uint256 step);
    event QuestCompleted(uint256 indexed questId, address indexed user);

    function createQuest(string calldata title, string calldata description, string[] calldata steps) external returns (uint256) {
        require(bytes(title).length > 0, "Title required");
        require(steps.length >= 1 && steps.length <= 10, "1-10 steps");
        uint256 id = quests.length;
        quests.push();
        Quest storage q = quests[id];
        q.id = id; q.creator = msg.sender; q.title = title;
        q.description = description; q.createdAt = block.timestamp; q.active = true;
        for (uint256 i = 0; i < steps.length; i++) q.steps.push(steps[i]);
        emit QuestCreated(id, msg.sender, title, steps.length);
        return id;
    }

    function completeStep(uint256 questId, uint256 step) external {
        require(questId < quests.length, "Not found");
        Quest storage q = quests[questId];
        require(q.active, "Quest inactive");
        require(!completed[questId][msg.sender], "Already completed");
        require(step < q.steps.length, "Invalid step");
        require(step == progress[questId][msg.sender], "Must complete in order");
        progress[questId][msg.sender]++;
        emit StepCompleted(questId, msg.sender, step);
        if (progress[questId][msg.sender] == q.steps.length) {
            completed[questId][msg.sender] = true;
            q.completedCount++;
            emit QuestCompleted(questId, msg.sender);
        }
    }

    function getQuest(uint256 id) external view returns (
        address creator, string memory title, string memory description,
        string[] memory steps, uint256 completedCount, bool active
    ) {
        require(id < quests.length, "Not found");
        Quest storage q = quests[id];
        return (q.creator, q.title, q.description, q.steps, q.completedCount, q.active);
    }

    function getAll(uint256 count) external view returns (Quest[] memory) {
        uint256 len = quests.length;
        uint256 n = count > len ? len : count;
        Quest[] memory result = new Quest[](n);
        for (uint256 i = 0; i < n; i++) result[i] = quests[len - 1 - i];
        return result;
    }

    function total() external view returns (uint256) { return quests.length; }
}
