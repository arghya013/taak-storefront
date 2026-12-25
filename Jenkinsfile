// Runs in Jenkins on the owner's computer, for every branch of this repository.
//   any branch : build, type check, tests, start the container and ask it for pages
//   release    : also checks the version number, then updates the test shop
//   main       : also tags the version, then updates the live shop
pipeline {
  agent any
  options {
    timestamps()
    timeout(time: 30, unit: 'MINUTES')
    disableConcurrentBuilds()
    buildDiscarder(logRotator(numToKeepStr: '20'))
  }
  environment {
    IMAGE = "taak:${env.GIT_COMMIT}"
  }
  stages {
    stage('Version') {
      when { anyOf { branch 'release'; branch 'main' } }
      steps { powershell './pipeline/version.ps1' }
    }
    // The code is built and tested inside Docker, so it sees none of this computer's files or keys. Only the finished shop is kept.
    stage('Build and test') {
      steps { bat 'docker build --progress plain --target check --output type=cacheonly .' }
    }
    stage('Make the container') {
      steps { bat 'docker build --progress plain -t %IMAGE% .' }
    }
    stage('Start') {
      steps { powershell './pipeline/start.ps1' }
    }
    stage('Tag') {
      when { branch 'main' }
      steps { powershell './pipeline/tag.ps1' }
    }
    stage('Update the test shop') {
      when { branch 'release' }
      steps { script { deploy('render-test') } }
    }
    stage('Update the live shop') {
      when { branch 'main' }
      steps { script { deploy('render-live') } }
    }
  }
  post {
    always { bat(returnStatus: true, script: 'docker rmi %IMAGE%') }
  }
}

// Render gives each shop a secret address. Opening it starts an update. It is stored in Jenkins, never here.
def deploy(String name) {
  try {
    withCredentials([string(credentialsId: name, variable: 'HOOK')]) {
      powershell './pipeline/deploy.ps1'
    }
  } catch (org.jenkinsci.plugins.credentialsbinding.impl.CredentialNotFoundException e) {
    echo "Nothing was sent to Render: Jenkins has no credential called ${name} yet."
  }
}
