from .blockchain import BlockchainController # Assuming the class is defined here
from typing import Optional

# --- GLOBAL BLOCKCHAIN CONTROLLER ---
# This variable is imported by main.py and all router files.
blockchain_controller: Optional[BlockchainController] = None

def initialize_blockchain_controller():
    """
    Initializes the connection to the Ganache blockchain and sets the global controller.
    Called once during application startup in main.py.
    """
    global blockchain_controller
    try:
        # Initialize the controller using the configuration inside backend/blockchain.py
        controller = BlockchainController()
        print("✅ BLOCKCHAIN: Successfully connected to Ganache and initialized contract.")
        blockchain_controller = controller
    # FIX: Catch the standard built-in ConnectionError, as Web3.py often wraps its network errors using this.
    except ConnectionError as e:
        print("❌ BLOCKCHAIN ERROR: Failed to connect to Ganache. Is ganache-cli running on 127.0.0.1:8545?")
        print(f"Details: {e}")
        # blockchain_controller remains None, and routes should handle the 503 error
    except FileNotFoundError as e:
        print("❌ BLOCKCHAIN ERROR: Missing ABI file. Did you run 'truffle compile' and 'truffle migrate'?")
        print(f"Details: {e}")
