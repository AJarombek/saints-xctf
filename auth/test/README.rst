Overview
--------

E2E tests for the SaintsXCTF Auth API. They use the test runner that is built into Node.js, so there are no packages to
install. Without ``CLIENT_SECRET``, the tests that sign in are skipped.

Commands
--------

.. code-block:: bash

    nvm use 24
    export TEST_ENV=prod
    export CLIENT_SECRET=xxxx
    npm test

Files
-----

+-----------------------------+----------------------------------------------------------------------------------------------+
| Filename                    | Description                                                                                  |
+=============================+==============================================================================================+
| ``package.json``            | Commands for the E2E tests.                                                                  |
+-----------------------------+----------------------------------------------------------------------------------------------+
| ``test.js``                 | E2E tests which call the SaintsXCTF Auth API.                                                |
+-----------------------------+----------------------------------------------------------------------------------------------+
