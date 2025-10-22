from .blockchain import BlockchainController
from typing import Optional
import logging

# Set up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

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
        
        # Verify the connection is actually working
        if hasattr(controller, 'w3') and controller.w3:
            if not controller.w3.is_connected():
                raise ConnectionError("Web3 provider is initialized but not connected to Ganache")
            
            # Log connection details for debugging
            try:
                chain_id = controller.w3.eth.chain_id
                block_number = controller.w3.eth.block_number
                logger.info(f"✅ BLOCKCHAIN: Connected to Ganache (Chain ID: {chain_id}, Block: {block_number})")
            except Exception as e:
                logger.warning(f"⚠️ BLOCKCHAIN: Connected but cannot read chain info: {e}")
        
        logger.info("✅ BLOCKCHAIN: Successfully initialized contract.")
        blockchain_controller = controller
        return True
        
    except ConnectionError as e:
        logger.error("❌ BLOCKCHAIN ERROR: Failed to connect to Ganache.")
        logger.error("   → Is ganache-cli running on http://127.0.0.1:8545?")
        logger.error(f"   → Details: {e}")
        blockchain_controller = None
        return False
        
    except FileNotFoundError as e:
        logger.error("❌ BLOCKCHAIN ERROR: Missing contract ABI or build files.")
        logger.error("   → Did you run 'truffle compile' and 'truffle migrate'?")
        logger.error(f"   → Details: {e}")
        blockchain_controller = None
        return False
        
    except OSError as e:
        # Catches network-related errors like "Connection refused"
        logger.error("❌ BLOCKCHAIN ERROR: Network/OS error connecting to Ganache.")
        logger.error("   → Check if Ganache is running and accessible at http://127.0.0.1:8545")
        logger.error(f"   → Details: {e}")
        blockchain_controller = None
        return False
        
    except Exception as e:
        # Catch any other unexpected errors
        logger.error(f"❌ BLOCKCHAIN ERROR: Unexpected error during initialization.")
        logger.error(f"   → Error type: {type(e).__name__}")
        logger.error(f"   → Details: {e}")
        # Print full traceback for debugging
        import traceback
        logger.error(f"   → Traceback:\n{traceback.format_exc()}")
        blockchain_controller = None
        return False


def get_blockchain_status():
    """
    Returns the current status of the blockchain connection.
    Useful for health check endpoints.
    """
    if blockchain_controller is None:
        return {
            "status": "unavailable",
            "message": "Blockchain controller not initialized",
            "connected": False
        }
    
    try:
        if hasattr(blockchain_controller, 'w3') and blockchain_controller.w3:
            is_connected = blockchain_controller.w3.is_connected()
            if is_connected:
                chain_id = blockchain_controller.w3.eth.chain_id
                block_number = blockchain_controller.w3.eth.block_number
                return {
                    "status": "connected",
                    "message": "Blockchain is operational",
                    "connected": True,
                    "chain_id": chain_id,
                    "block_number": block_number
                }
            else:
                return {
                    "status": "disconnected",
                    "message": "Web3 provider is not connected",
                    "connected": False
                }
        else:
            return {
                "status": "unavailable",
                "message": "Web3 provider not found",
                "connected": False
            }
    except Exception as e:
        return {
            "status": "error",
            "message": f"Error checking blockchain status: {str(e)}",
            "connected": False
        }
