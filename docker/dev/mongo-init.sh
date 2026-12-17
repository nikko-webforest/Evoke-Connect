#!/bin/sh
# Makes the development MongoDB a single-node replica set.
# Rocket.Chat needs a replica set for transactions and change streams, not for oplog tailing.
# Safe to run on every start: an already initiated set is left untouched.
set -e

mongosh --host mongo --quiet --eval '
  try {
    rs.status();
    print("replica set rs0 already initiated");
  } catch (e) {
    rs.initiate({ _id: "rs0", members: [{ _id: 0, host: "mongo:27017" }] });
    print("replica set rs0 initiated");
  }'
