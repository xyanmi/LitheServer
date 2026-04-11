#!/usr/bin/env python3
"""
Setup script for LitheServer
"""

from setuptools import setup, find_packages
import os

# Read README file
def read_readme():
    try:
        with open('README.md', 'r', encoding='utf-8') as f:
            return f.read()
    except FileNotFoundError:
        return "LitheServer - Light local file sharing with a calm browser workspace"

setup(
    name='litheserver',
    version='0.2.0',
    author='xyanmi',
    author_email='youryanmi@gmail.com', 
    description='Light local file sharing with a calm browser workspace',
    long_description=read_readme(),
    long_description_content_type='text/markdown',
    url='https://github.com/xyanmi/litheserver',
    packages=find_packages(),
    python_requires='>=3.6',
    install_requires=[
        # No external dependencies - uses only Python standard library
    ],
    entry_points={
        'console_scripts': [
            'litheserver=litheserver.__main__:main',
        ],
    },
    classifiers=[
        'Development Status :: 4 - Beta',
        'Intended Audience :: Developers',
        'Operating System :: OS Independent',
        'Programming Language :: Python :: 3',
        'Programming Language :: Python :: 3.6',
        'Programming Language :: Python :: 3.7',
        'Programming Language :: Python :: 3.8',
        'Programming Language :: Python :: 3.9',
        'Programming Language :: Python :: 3.10',
        'Programming Language :: Python :: 3.11',
        'Programming Language :: Python :: 3.12',
        'Topic :: Internet :: WWW/HTTP :: HTTP Servers',
        'Topic :: System :: Filesystems',
    ],
    keywords='file server, http server, web interface, file sharing, local server, lightweight',
    project_urls={
        'Bug Reports': 'https://github.com/xyanmi/litheserver/issues',
        'Source': 'https://github.com/xyanmi/litheserver',
    },
    include_package_data=True,
    package_data={
        'litheserver': ['*', 'static/*'],
    },
) 
